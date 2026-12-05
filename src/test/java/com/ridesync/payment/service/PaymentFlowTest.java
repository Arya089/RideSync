package com.ridesync.payment.service;

import com.ridesync.booking.dto.BookingResponse;
import com.ridesync.booking.entity.Booking;
import com.ridesync.booking.repository.BookingRepository;
import com.ridesync.booking.service.BookingService;
import com.ridesync.common.exception.ApiException;
import com.ridesync.payment.dto.InitiatePaymentResponse;
import com.ridesync.payment.dto.PaymentResponse;
import com.ridesync.payment.dto.VerifyPaymentRequest;
import com.ridesync.payment.entity.Payment;
import com.ridesync.payment.repository.PaymentRepository;
import com.ridesync.ride.entity.Ride;
import com.ridesync.ride.repository.RideRepository;
import com.ridesync.support.IntegrationTest;
import com.ridesync.support.TestData;
import com.ridesync.user.entity.User;
import com.ridesync.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

@IntegrationTest
class PaymentFlowTest {

    @Value("${app.payment.key-secret}") String keySecret;
    @Value("${app.payment.webhook-secret}") String webhookSecret;

    @Autowired UserRepository users;
    @Autowired RideRepository rides;
    @Autowired BookingRepository bookings;
    @Autowired PaymentRepository payments;
    @Autowired BookingService bookingService;
    @Autowired PaymentService paymentService;

    private record Fixture(User passenger, Ride ride, BookingResponse booking) {
    }

    private Fixture fixture() {
        User driver = TestData.user(users, User.Role.DRIVER);
        User passenger = TestData.user(users, User.Role.PASSENGER);
        Ride ride = TestData.ride(rides, driver, 3);
        BookingResponse booking = bookingService.book(passenger.getEmail(), ride.getId(), 1);
        return new Fixture(passenger, ride, booking);
    }

    private VerifyPaymentRequest signed(String orderId, String paymentId) {
        return new VerifyPaymentRequest(orderId, paymentId,
                Signatures.hmacSha256Hex(keySecret, orderId + "|" + paymentId));
    }

    private Booking.Status statusOf(Long bookingId) {
        return bookings.findById(bookingId).orElseThrow().getStatus();
    }

    @Test
    void initiatingTwiceReusesTheSameOrder() {
        Fixture f = fixture();
        InitiatePaymentResponse first = paymentService.initiate(f.passenger().getEmail(), f.booking().id());
        InitiatePaymentResponse second = paymentService.initiate(f.passenger().getEmail(), f.booking().id());
        assertEquals(first.orderId(), second.orderId());
        assertEquals(20000L, first.amountPaise());
    }

    @Test
    void wrongSignatureIsRejectedAndBookingStaysPending() {
        Fixture f = fixture();
        InitiatePaymentResponse order = paymentService.initiate(f.passenger().getEmail(), f.booking().id());
        ApiException ex = assertThrows(ApiException.class, () -> paymentService.verify(
                f.passenger().getEmail(), new VerifyPaymentRequest(order.orderId(), "pay_1", "deadbeef")));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertEquals(Booking.Status.PENDING, statusOf(f.booking().id()));
    }

    @Test
    void correctSignatureConfirmsTheBookingAndRepeatingIsHarmless() {
        Fixture f = fixture();
        InitiatePaymentResponse order = paymentService.initiate(f.passenger().getEmail(), f.booking().id());
        PaymentResponse first = paymentService.verify(f.passenger().getEmail(), signed(order.orderId(), "pay_1"));
        assertEquals("PAID", first.status());
        assertEquals(Booking.Status.CONFIRMED, statusOf(f.booking().id()));
        PaymentResponse again = paymentService.verify(f.passenger().getEmail(), signed(order.orderId(), "pay_1"));
        assertEquals("PAID", again.status());
    }

    @Test
    void webhookConfirmsTheBookingWithoutAClientCallback() {
        Fixture f = fixture();
        InitiatePaymentResponse order = paymentService.initiate(f.passenger().getEmail(), f.booking().id());
        String body = "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_wh_1\","
                + "\"order_id\":\"" + order.orderId() + "\",\"status\":\"captured\"}}}}";
        String signature = Signatures.hmacSha256Hex(webhookSecret, body);

        paymentService.handleWebhook(body, signature);
        assertEquals(Booking.Status.CONFIRMED, statusOf(f.booking().id()));

        paymentService.handleWebhook(body, signature); // replay must be harmless
        assertEquals(Booking.Status.CONFIRMED, statusOf(f.booking().id()));
    }

    @Test
    void webhookWithABadSignatureIsRejected() {
        Fixture f = fixture();
        InitiatePaymentResponse order = paymentService.initiate(f.passenger().getEmail(), f.booking().id());
        String body = "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_wh_2\","
                + "\"order_id\":\"" + order.orderId() + "\",\"status\":\"captured\"}}}}";
        ApiException ex = assertThrows(ApiException.class, () -> paymentService.handleWebhook(body, "wrongsig"));
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
        assertEquals(Booking.Status.PENDING, statusOf(f.booking().id()));
    }

    @Test
    void latePaymentOnAnExpiredBookingIsFlaggedForRefund() {
        Fixture f = fixture();
        InitiatePaymentResponse order = paymentService.initiate(f.passenger().getEmail(), f.booking().id());

        bookingService.expire(f.booking().id());
        assertEquals(Booking.Status.CANCELLED, statusOf(f.booking().id()));
        assertEquals(3, rides.findById(f.ride().getId()).orElseThrow().getAvailableSeats(), "seat must be released");

        ApiException ex = assertThrows(ApiException.class,
                () -> paymentService.verify(f.passenger().getEmail(), signed(order.orderId(), "pay_late")));
        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertEquals(Payment.Status.REFUND_REQUIRED,
                payments.findByRazorpayOrderId(order.orderId()).orElseThrow().getStatus());
    }
}
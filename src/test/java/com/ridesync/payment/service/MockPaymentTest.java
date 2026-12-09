package com.ridesync.payment.service;

import com.ridesync.booking.dto.BookingResponse;
import com.ridesync.booking.entity.Booking;
import com.ridesync.booking.repository.BookingRepository;
import com.ridesync.booking.service.BookingService;
import com.ridesync.payment.dto.PaymentResponse;
import com.ridesync.ride.entity.Ride;
import com.ridesync.ride.repository.RideRepository;
import com.ridesync.support.IntegrationTest;
import com.ridesync.support.TestData;
import com.ridesync.user.entity.User;
import com.ridesync.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import static org.junit.jupiter.api.Assertions.assertEquals;

@IntegrationTest
class MockPaymentTest {

    @Autowired UserRepository users;
    @Autowired RideRepository rides;
    @Autowired BookingRepository bookings;
    @Autowired BookingService bookingService;
    @Autowired MockPaymentService mockPayments;

    @Test
    void demoPaymentConfirmsTheBookingThroughTheRealFlow() {
        User driver = TestData.user(users, User.Role.DRIVER);
        User passenger = TestData.user(users, User.Role.PASSENGER);
        Ride ride = TestData.ride(rides, driver, 3);
        BookingResponse booking = bookingService.book(passenger.getEmail(), ride.getId(), 1);

        PaymentResponse payment = mockPayments.pay(passenger.getEmail(), booking.id());

        assertEquals("PAID", payment.status());
        assertEquals(Booking.Status.CONFIRMED, bookings.findById(booking.id()).orElseThrow().getStatus());
    }
}

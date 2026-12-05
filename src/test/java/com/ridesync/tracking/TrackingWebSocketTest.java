package com.ridesync.tracking;

import com.ridesync.auth.security.JwtService;
import com.ridesync.booking.dto.BookingResponse;
import com.ridesync.booking.entity.Booking;
import com.ridesync.booking.repository.BookingRepository;
import com.ridesync.booking.service.BookingService;
import com.ridesync.ride.entity.Ride;
import com.ridesync.ride.repository.RideRepository;
import com.ridesync.ride.service.RideLifecycleService;
import com.ridesync.support.IntegrationTest;
import com.ridesync.support.TestData;
import com.ridesync.user.entity.User;
import com.ridesync.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.WebSocket;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@IntegrationTest
class TrackingWebSocketTest {

    @Value("${local.server.port}") int port;

    @Autowired UserRepository users;
    @Autowired RideRepository rides;
    @Autowired BookingRepository bookings;
    @Autowired BookingService bookingService;
    @Autowired RideLifecycleService lifecycle;
    @Autowired JwtService jwtService;
    @Autowired PlatformTransactionManager txManager;

    private final HttpClient client = HttpClient.newHttpClient();

    private static class Inbox implements WebSocket.Listener {
        final BlockingQueue<String> messages = new LinkedBlockingQueue<>();

        @Override
        public void onOpen(WebSocket ws) {
            ws.request(1);
        }

        @Override
        public CompletionStage<?> onText(WebSocket ws, CharSequence data, boolean last) {
            messages.add(data.toString());
            ws.request(1);
            return null;
        }

        String next() throws InterruptedException {
            return messages.poll(5, TimeUnit.SECONDS);
        }
    }

    private record Scenario(User driver, User passenger, Ride ride) {
    }

    /** A ride with a CONFIRMED booking, optionally already started. */
    private Scenario scenario(boolean start) {
        User driver = TestData.user(users, User.Role.DRIVER);
        User passenger = TestData.user(users, User.Role.PASSENGER);
        Ride ride = TestData.ride(rides, driver, 3);
        BookingResponse booking = bookingService.book(passenger.getEmail(), ride.getId(), 1);
        new TransactionTemplate(txManager).executeWithoutResult(s ->
                bookings.transition(booking.id(), Booking.Status.PENDING, Booking.Status.CONFIRMED));
        if (start) {
            lifecycle.start(driver.getEmail(), ride.getId());
        }
        return new Scenario(driver, passenger, ride);
    }

    private URI uri(Ride ride, String token) {
        String query = token == null ? "" : "?token=" + token;
        return URI.create("ws://localhost:" + port + "/ws/location/" + ride.getId() + query);
    }

    private WebSocket connect(Ride ride, User user, Inbox inbox) throws Exception {
        return client.newWebSocketBuilder()
                .buildAsync(uri(ride, jwtService.generateToken(user)), inbox)
                .get(5, TimeUnit.SECONDS);
    }

    private static void send(WebSocket ws, String text) throws Exception {
        ws.sendText(text, true).get(5, TimeUnit.SECONDS);
    }

    @Test
    void passengerReceivesTheDriversLocation() throws Exception {
        Scenario s = scenario(true);
        Inbox passengerBox = new Inbox();
        WebSocket passenger = connect(s.ride(), s.passenger(), passengerBox);
        WebSocket driver = connect(s.ride(), s.driver(), new Inbox());

        send(driver, "{\"lat\":12.95,\"lng\":77.59}");
        String msg = passengerBox.next();

        assertNotNull(msg, "passenger must receive the point");
        assertTrue(msg.contains("12.950000") && msg.contains("77.590000"), msg);
        passenger.abort();
        driver.abort();
    }

    @Test
    void lateJoinerGetsTheLastPositionFromRedis() throws Exception {
        Scenario s = scenario(true);
        Inbox earlyBox = new Inbox();
        WebSocket early = connect(s.ride(), s.passenger(), earlyBox);
        WebSocket driver = connect(s.ride(), s.driver(), new Inbox());

        send(driver, "{\"lat\":12.95,\"lng\":77.59}");
        assertNotNull(earlyBox.next(), "early passenger must receive the point first");

        Inbox lateBox = new Inbox();
        WebSocket late = connect(s.ride(), s.passenger(), lateBox);
        String msg = lateBox.next();
        assertNotNull(msg, "late joiner must get the last position immediately");
        assertTrue(msg.contains("12.950000"), msg);
        early.abort();
        driver.abort();
        late.abort();
    }

    @Test
    void passengerCannotSendLocations() throws Exception {
        Scenario s = scenario(true);
        Inbox box = new Inbox();
        WebSocket passenger = connect(s.ride(), s.passenger(), box);

        send(passenger, "{\"lat\":1,\"lng\":1}");
        String msg = box.next();

        assertNotNull(msg);
        assertTrue(msg.contains("only the driver can send locations"), msg);
        passenger.abort();
    }

    @Test
    void driverCannotSendBeforeTheRideStarts() throws Exception {
        Scenario s = scenario(false);
        Inbox box = new Inbox();
        WebSocket driver = connect(s.ride(), s.driver(), box);

        send(driver, "{\"lat\":12.95,\"lng\":77.59}");
        String msg = box.next();

        assertNotNull(msg);
        assertTrue(msg.contains("ride is not in progress"), msg);
        driver.abort();
    }

    @Test
    void aUserWithoutAConfirmedBookingIsRefused() {
        Scenario s = scenario(true);
        User stranger = TestData.user(users, User.Role.PASSENGER);
        URI strangerUri = uri(s.ride(), jwtService.generateToken(stranger));
        assertThrows(ExecutionException.class, () ->
                client.newWebSocketBuilder().buildAsync(strangerUri, new Inbox()).get(5, TimeUnit.SECONDS));
    }

    @Test
    void aConnectionWithoutATokenIsRefused() {
        Scenario s = scenario(true);
        URI noToken = uri(s.ride(), null);
        assertThrows(ExecutionException.class, () ->
                client.newWebSocketBuilder().buildAsync(noToken, new Inbox()).get(5, TimeUnit.SECONDS));
    }
}
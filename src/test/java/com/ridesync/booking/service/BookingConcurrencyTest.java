package com.ridesync.booking.service;

import com.ridesync.booking.entity.Booking;
import com.ridesync.booking.repository.BookingRepository;
import com.ridesync.common.exception.ApiException;
import com.ridesync.ride.entity.Ride;
import com.ridesync.ride.repository.RideRepository;
import com.ridesync.support.IntegrationTest;
import com.ridesync.support.TestData;
import com.ridesync.user.entity.User;
import com.ridesync.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

@IntegrationTest
class BookingConcurrencyTest {

    @Autowired UserRepository users;
    @Autowired RideRepository rides;
    @Autowired BookingRepository bookings;
    @Autowired BookingService bookingService;
    @Autowired StringRedisTemplate redis;

    @Test
    void tenSimultaneousRequestsForThreeSeatsProduceExactlyThreeBookings() throws Exception {
        int requests = 10;
        User driver = TestData.user(users, User.Role.DRIVER);
        Ride ride = TestData.ride(rides, driver, 3);
        List<String> emails = new ArrayList<>();
        for (int i = 0; i < requests; i++) {
            emails.add(TestData.user(users, User.Role.PASSENGER).getEmail());
        }

        ExecutorService pool = Executors.newFixedThreadPool(requests);
        CountDownLatch ready = new CountDownLatch(requests);
        CountDownLatch go = new CountDownLatch(1);
        List<Future<Integer>> results = new ArrayList<>();
        for (String email : emails) {
            results.add(pool.submit(() -> {
                ready.countDown();
                go.await();
                try {
                    bookingService.book(email, ride.getId(), 1);
                    return 201;
                } catch (ApiException e) {
                    return e.getStatus().value();
                }
            }));
        }
        ready.await();
        go.countDown();

        int created = 0;
        int conflicts = 0;
        for (Future<Integer> f : results) {
            int status = f.get(30, TimeUnit.SECONDS);
            if (status == 201) {
                created++;
            } else if (status == 409) {
                conflicts++;
            }
        }
        pool.shutdown();

        assertEquals(3, created, "exactly 3 bookings must succeed");
        assertEquals(7, conflicts, "the other 7 must be rejected with 409");
        assertEquals(0, rides.findById(ride.getId()).orElseThrow().getAvailableSeats());
        assertEquals(3, bookings.countByRideIdAndStatus(ride.getId(), Booking.Status.PENDING));
        assertFalse(Boolean.TRUE.equals(redis.hasKey("booking:lock:" + ride.getId())), "lock must be released");
    }
}
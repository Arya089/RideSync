package com.ridesync.ride.service;

import com.ridesync.ride.entity.Ride;
import com.ridesync.ride.repository.RideRepository;
import com.ridesync.support.IntegrationTest;
import com.ridesync.support.TestData;
import com.ridesync.user.entity.User;
import com.ridesync.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@IntegrationTest
class RideSearchTest {

    @Autowired UserRepository users;
    @Autowired RideRepository rides;

    private static boolean found(List<Ride> list, Ride ride) {
        return list.stream().anyMatch(r -> r.getId().equals(ride.getId()));
    }

    @Test
    void radiusSeatsAndTimeFiltersWork() {
        User driver = TestData.user(users, User.Role.DRIVER);
        Ride ride = TestData.ride(rides, driver, 3);
        Instant from = Instant.now();
        Instant to = from.plus(3, ChronoUnit.DAYS);

        // Majestic bus station -> Mysore centre: a few km from the ride's start and end
        assertTrue(found(rides.search(12.9767, 77.5713, 12.3052, 76.6553, 1, from, to, 10_000), ride),
                "10 km radius must match");
        assertFalse(found(rides.search(12.9767, 77.5713, 12.3052, 76.6553, 1, from, to, 1_000), ride),
                "1 km radius is too small");
        assertFalse(found(rides.search(12.9767, 77.5713, 12.3052, 76.6553, 4, from, to, 10_000), ride),
                "needs more seats than the ride has");
        assertFalse(found(rides.search(12.9767, 77.5713, 12.3052, 76.6553, 1,
                        to.plus(1, ChronoUnit.DAYS), to.plus(2, ChronoUnit.DAYS), 10_000), ride),
                "ride is outside this time window");
    }
}
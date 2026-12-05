package com.ridesync.support;

import com.ridesync.ride.entity.Ride;
import com.ridesync.ride.repository.RideRepository;
import com.ridesync.user.entity.User;
import com.ridesync.user.repository.UserRepository;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.PrecisionModel;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

public final class TestData {

    private static final GeometryFactory GEO = new GeometryFactory(new PrecisionModel(), 4326);

    private TestData() {
    }

    public static User user(UserRepository users, User.Role role) {
        String tag = UUID.randomUUID().toString().substring(0, 8);
        return users.save(User.builder()
                .email(role.name().toLowerCase() + "-" + tag + "@test.com")
                .passwordHash("not-a-real-hash")
                .fullName("Test " + role)
                .role(role)
                .build());
    }

    public static Ride ride(RideRepository rides, User driver, int seats) {
        return rides.save(Ride.builder()
                .driver(driver)
                .originName("Bangalore")
                .destinationName("Mysore")
                .originPoint(GEO.createPoint(new Coordinate(77.5946, 12.9716)))
                .destinationPoint(GEO.createPoint(new Coordinate(76.6394, 12.2958)))
                .departureTime(Instant.now().plus(2, ChronoUnit.DAYS))
                .totalSeats(seats)
                .availableSeats(seats)
                .pricePerSeat(new BigDecimal("200.00"))
                .status(Ride.Status.SCHEDULED)
                .build());
    }
}
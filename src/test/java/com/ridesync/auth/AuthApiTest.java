package com.ridesync.auth;

import com.ridesync.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDateTime;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@IntegrationTest
class AuthApiTest {

    @Value("${local.server.port}") int port;

    private final HttpClient http = HttpClient.newHttpClient();
    private static final Pattern TOKEN = Pattern.compile("\"token\"\\s*:\\s*\"([^\"]+)\"");
    private static final Pattern ID = Pattern.compile("\"id\"\\s*:\\s*(\\d+)");

    private HttpResponse<String> send(String method, String path, String json, String token) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json");
        if (token != null) {
            b.header("Authorization", "Bearer " + token);
        }
        HttpRequest.BodyPublisher body = json == null
                ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(json);
        return http.send(b.method(method, body).build(), HttpResponse.BodyHandlers.ofString());
    }

    private static String unique(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().substring(0, 8) + "@test.com";
    }

    private static String registerJson(String email, String password, String role) {
        return "{\"email\":\"" + email + "\",\"password\":\"" + password
                + "\",\"fullName\":\"Test User\",\"phone\":\"9999999999\",\"role\":\"" + role + "\"}";
    }

    private String register(String email, String role) throws Exception {
        HttpResponse<String> res = send("POST", "/api/auth/register", registerJson(email, "Password123", role), null);
        assertEquals(201, res.statusCode());
        Matcher m = TOKEN.matcher(res.body());
        assertTrue(m.find(), "response must contain a token");
        return m.group(1);
    }

    private static String rideJson() {
        return "{\"originName\":\"Bangalore\",\"originLat\":12.9716,\"originLng\":77.5946,"
                + "\"destinationName\":\"Mysore\",\"destLat\":12.2958,\"destLng\":76.6394,"
                + "\"departureTime\":\"" + LocalDateTime.now().plusDays(3).withNano(0).withSecond(30)
                + "\",\"totalSeats\":3,\"pricePerSeat\":200}";
    }

    @Test
    void registerLoginAndReadProfile() throws Exception {
        String email = unique("driver");
        register(email, "DRIVER");

        HttpResponse<String> login = send("POST", "/api/auth/login",
                "{\"email\":\"" + email + "\",\"password\":\"Password123\"}", null);
        assertEquals(200, login.statusCode());
        Matcher m = TOKEN.matcher(login.body());
        assertTrue(m.find());

        HttpResponse<String> profile = send("GET", "/api/users/profile", null, m.group(1));
        assertEquals(200, profile.statusCode());
        assertTrue(profile.body().contains(email));
    }

    @Test
    void protectedEndpointsRequireAToken() throws Exception {
        assertEquals(401, send("GET", "/api/users/profile", null, null).statusCode());
    }

    @Test
    void duplicateEmailIsRejectedWith409() throws Exception {
        String email = unique("dup");
        register(email, "PASSENGER");
        assertEquals(409, send("POST", "/api/auth/register", registerJson(email, "Password123", "PASSENGER"), null).statusCode());
    }

    @Test
    void weakPasswordIsRejectedWith400() throws Exception {
        assertEquals(400, send("POST", "/api/auth/register", registerJson(unique("weak"), "123", "PASSENGER"), null).statusCode());
    }

    @Test
    void passengerCannotPostARide() throws Exception {
        String token = register(unique("passenger"), "PASSENGER");
        assertEquals(403, send("POST", "/api/rides/post", rideJson(), token).statusCode());
    }

    @Test
    void driverCannotBookARide() throws Exception {
        String token = register(unique("driver"), "DRIVER");
        HttpResponse<String> posted = send("POST", "/api/rides/post", rideJson(), token);
        assertEquals(201, posted.statusCode());
        Matcher m = ID.matcher(posted.body());
        assertTrue(m.find());
        assertEquals(403, send("POST", "/api/rides/" + m.group(1) + "/book", "{\"seats\":1}", token).statusCode());
    }
}
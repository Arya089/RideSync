package com.ridesync.payment.controller;

import com.ridesync.payment.dto.InitiatePaymentRequest;
import com.ridesync.payment.dto.PaymentResponse;
import com.ridesync.payment.service.MockPaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.payment.mock", havingValue = "true")
public class MockPaymentController {

    private final MockPaymentService mockPaymentService;

    @PostMapping("/mock-pay")
    @PreAuthorize("hasRole('PASSENGER')")
    public PaymentResponse pay(@Valid @RequestBody InitiatePaymentRequest req,
                               Authentication authentication) {
        return mockPaymentService.pay(authentication.getName(), req.bookingId());
    }
}

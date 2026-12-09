package com.ridesync.payment.service;

import com.ridesync.payment.dto.InitiatePaymentResponse;
import com.ridesync.payment.dto.PaymentResponse;
import com.ridesync.payment.dto.VerifyPaymentRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.util.UUID;

/**
 * Demo-only payment completion. It exists only when app.payment.mock=true and runs the
 * real initiate and verify flow, signing with the server-side secret, so no secret ever
 * reaches the browser. It is not a transaction itself: it calls PaymentService through
 * its proxy so every step runs in its own transaction.
 */
@Service
@ConditionalOnProperty(name = "app.payment.mock", havingValue = "true")
public class MockPaymentService {

    private final PaymentService paymentService;
    private final String keySecret;

    public MockPaymentService(PaymentService paymentService,
                              @Value("${app.payment.key-secret}") String keySecret) {
        this.paymentService = paymentService;
        this.keySecret = keySecret;
    }

    public PaymentResponse pay(String email, Long bookingId) {
        InitiatePaymentResponse order = paymentService.initiate(email, bookingId);
        String paymentId = "pay_demo_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        String signature = Signatures.hmacSha256Hex(keySecret, order.orderId() + "|" + paymentId);
        return paymentService.verify(email, new VerifyPaymentRequest(order.orderId(), paymentId, signature));
    }
}

package sba.esneaker.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import sba.esneaker.dto.payment.BankConfigResponse;
import sba.esneaker.dto.payment.PaymentLinkResponse;
import sba.esneaker.dto.payment.PaymentWebhookResponse;
import sba.esneaker.dto.payment.PaymentWebhookResult;
import sba.esneaker.security.CustomUserDetails;
import sba.esneaker.service.PaymentProcessingService;

import java.util.Map;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentProcessingService paymentProcessingService;

    /**
     * Lấy thông tin tài khoản ngân hàng để hiển thị QR
     */
    @GetMapping("/config")
    public ResponseEntity<BankConfigResponse> getBankConfig() {
        return ResponseEntity.ok(paymentProcessingService.getBankConfig());
    }

    /**
     * Tạo Link thanh toán có Chữ ký (Module P5 - Tùng)
     */
    @GetMapping("/create-link/{orderCode}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PaymentLinkResponse> createPaymentLink(
            @PathVariable String orderCode,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(paymentProcessingService.createPaymentLink(orderCode, userDetails));
    }

    /**
     * Webhook url cung cấp cho SePay để push giao dịch ngay lập tức khi khách
     * chuyển khoản thành công.
     */
    /**
     * Webhook url cung cấp cho SePay để push giao dịch ngay lập tức khi khách
     * chuyển khoản thành công.
     * Hỗ trợ 2 kiểu dữ liệu:
     * 1. Biến động số dư (Flat JSON)
     * 2. Cổng thanh toán IPN (Nested JSON)
     */
    @PostMapping("/sepay-webhook")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<PaymentWebhookResponse> handleSePayWebhook(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "x-sepay-secret-key", required = false) String sePayHeader,
            @RequestHeader(value = "X-Secret-Key", required = false) String xSecretKey,
            @RequestBody Map<String, Object> body) {
        PaymentWebhookResult result = paymentProcessingService.handleSePayWebhook(
                authHeader,
                sePayHeader,
                xSecretKey,
                body
        );
        return ResponseEntity.status(result.getStatus()).body(result.getBody());
    }
}

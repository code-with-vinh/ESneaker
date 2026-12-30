package sba.esneaker.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import sba.esneaker.dto.payment.BankConfigResponse;
import sba.esneaker.dto.payment.PaymentLinkResponse;
import sba.esneaker.dto.payment.PaymentWebhookResponse;
import sba.esneaker.dto.payment.PaymentWebhookResult;
import sba.esneaker.model.Order;
import sba.esneaker.model.enums.OrderStatus;
import sba.esneaker.model.enums.PaymentReconciliationReason;
import sba.esneaker.model.enums.PaymentMethod;
import sba.esneaker.model.enums.PaymentStatus;
import sba.esneaker.security.CustomUserDetails;

import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentProcessingService {

    private final SePayService sePayService;
    private final PaymentOrderLookupService paymentOrderLookupService;
    private final PaymentEntityLookupService paymentEntityLookupService;
    private final PaymentReconciliationService paymentReconciliationService;
    private final BankTransferSettlementService bankTransferSettlementService;

    @Value("${app.bank.name:}")
    private String bankName;

    @Value("${app.bank.account-number:}")
    private String accountNumber;

    @Value("${app.bank.account-name:}")
    private String accountName;

    @Value("${sepay.webhook.api-key:}")
    private String sePayWebhookApiKey;

    @Value("${sepay.webhook.backup-api-key:}")
    private String sePayWebhookBackupApiKey;

    public BankConfigResponse getBankConfig() {
        return BankConfigResponse.builder()
                .bankName(bankName)
                .accountNumber(accountNumber)
                .accountName(accountName)
                .build();
    }

    public PaymentLinkResponse createPaymentLink(String orderCode, CustomUserDetails userDetails) {
        Order order = paymentEntityLookupService.findOrderByOrderCode(orderCode)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));

        boolean isAdmin = userDetails.getUser().getRole() == sba.esneaker.model.enums.Role.ROLE_ADMIN;
        boolean isOwner = order.getUser() != null && order.getUser().getId().equals(userDetails.getUser().getId());
        if (!isAdmin && !isOwner) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not authorized to access this payment link");
        }
        if (order.getPaymentMethod() != PaymentMethod.BANK_TRANSFER) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment link is only available for bank transfer orders");
        }
        if (order.getStatus() != OrderStatus.PENDING || order.getPaymentStatus() == PaymentStatus.PAID) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Payment link is only available for pending unpaid orders");
        }

        return PaymentLinkResponse.builder()
                .checkoutUrl(sePayService.generateCheckoutUrl(order))
                .build();
    }

    @Transactional
    public PaymentWebhookResult handleSePayWebhook(
            String authHeader,
            String sePayHeader,
            String xSecretKey,
            Map<String, Object> body
    ) {
        if (sePayWebhookApiKey != null && !sePayWebhookApiKey.trim().isEmpty()) {
            String token = sePayWebhookApiKey.trim();
            String backupToken = sePayWebhookBackupApiKey != null ? sePayWebhookBackupApiKey.trim() : "";

            boolean authorized = matchesExactSecret(xSecretKey, token, backupToken)
                    || matchesExactSecret(sePayHeader, token, backupToken)
                    || matchesAuthorizationHeader(authHeader, token, backupToken);

            if (!authorized && body.containsKey("api_token") && matchesBodyToken(body.get("api_token"), token, backupToken)) {
                authorized = true;
            }
            if (!authorized && body.containsKey("token") && matchesBodyToken(body.get("token"), token, backupToken)) {
                authorized = true;
            }

            if (!authorized) {
                log.warn("Unauthorized Webhook! headers: X-Secret-Key={}, Auth={}", xSecretKey, authHeader);
                return result(HttpStatus.UNAUTHORIZED, false, "Unauthorized", null, null);
            }

            log.info("Webhook authorized successfully");
        }

        SePayService.SePayWebhookData data = sePayService.parseWebhook(body);
        log.info("Processing SePay Webhook: {}", data);
        return processSePayTransaction(data, body);
    }

    @Transactional
    public PaymentWebhookResult processSePayTransaction(
            SePayService.SePayWebhookData data,
            Map<String, Object> body
    ) {
        if (!data.isIncomingTransfer()) {
            return result(HttpStatus.OK, true, "Ignored outgoing transaction", null, null);
        }

        if (data.getTransactionId() == null) {
            return result(HttpStatus.OK, true, "Missing required data", null, null);
        }

        if (data.getOrderCode() == null) {
            paymentReconciliationService.recordForManualReview(
                    data,
                    body,
                    PaymentReconciliationReason.MISSING_CODE,
                    "Webhook không có mã thanh toán hợp lệ"
            );
            return result(HttpStatus.OK, true, "Queued for manual reconciliation", data.getTransactionId(), null);
        }

        if (paymentEntityLookupService.existsPaymentTransactionByRef(data.getTransactionId())) {
            log.info("Transaction {} already processed, skipping.", data.getTransactionId());
            return result(HttpStatus.OK, true, "Already processed", data.getTransactionId(), null);
        }

        String searchCode = data.getOrderCode().replace("-", "");
        String canonicalOrderCode = paymentOrderLookupService.findCanonicalOrderCode(searchCode);
        Order order = canonicalOrderCode != null
                ? paymentEntityLookupService.findOrderByOrderCodeForUpdate(canonicalOrderCode).orElse(null)
                : null;

        if (order == null) {
            log.warn("Order {} (normalized: {}) not found in DB", data.getOrderCode(), searchCode);
            paymentReconciliationService.recordForManualReview(
                    data,
                    body,
                    PaymentReconciliationReason.ORDER_NOT_FOUND,
                    "Không tìm thấy đơn hàng từ webhook SePay"
            );
            return result(HttpStatus.OK, true, "Queued for manual reconciliation", data.getTransactionId(), null);
        }

        if (order.getStatus() == OrderStatus.CANCELLED) {
            log.warn("Ignoring payment webhook for cancelled order {}", order.getOrderCode());
            paymentReconciliationService.recordForManualReview(
                    data,
                    body,
                    PaymentReconciliationReason.ORDER_CANCELLED,
                    "Tiền vào sau khi đơn hàng đã bị hủy"
            );
            return result(HttpStatus.OK, true, "Queued for manual reconciliation", data.getTransactionId(), order.getOrderCode());
        }
        if (order.getPaymentStatus() == PaymentStatus.PAID || order.getStatus() == OrderStatus.CONFIRMED) {
            log.info("Order {} already settled, skipping webhook side effects", order.getOrderCode());
            return result(HttpStatus.OK, true, "Order already settled", data.getTransactionId(), order.getOrderCode());
        }

        boolean isFullyPaid = data.getAmount().compareTo(order.getTotalPrice()) >= 0;

        if (!isFullyPaid) {
            log.warn("Ignoring insufficient payment for order {}. Received {}, expected {}",
                    order.getOrderCode(), data.getAmount(), order.getTotalPrice());
            paymentReconciliationService.recordForManualReview(
                    data,
                    body,
                    PaymentReconciliationReason.INSUFFICIENT_AMOUNT,
                    "Số tiền chuyển khoản chưa đủ để xác nhận đơn hàng"
            );
            return result(HttpStatus.OK, true, "Queued for manual reconciliation", data.getTransactionId(), order.getOrderCode());
        }

        try {
            bankTransferSettlementService.createPaidTransaction(
                    order,
                    data.getTransactionId(),
                    data.getAmount(),
                    "SEPAY_IPN"
            );
        } catch (DataIntegrityViolationException exception) {
            log.info("Transaction {} raced with another webhook worker, skipping duplicate write.", data.getTransactionId());
            return result(HttpStatus.OK, true, "Already processed", data.getTransactionId(), order.getOrderCode());
        }

        String successMessage = hasText(bankName)
                ? "Thanh toán thành công qua " + bankName
                : "Thanh toán thành công qua chuyển khoản";

        bankTransferSettlementService.confirmPaidOrder(
                order,
                successMessage,
                sba.esneaker.dto.mail.OrderConfirmationEmailData.EmailType.PAYMENT_SUCCESS
        );

        log.info("Order {} confirmed via webhook", data.getOrderCode());
        return result(HttpStatus.OK, true, "Payment processed successfully", data.getTransactionId(), order.getOrderCode());
    }

    private PaymentWebhookResult result(HttpStatus status, boolean success, String message, String transactionId, String orderCode) {
        return PaymentWebhookResult.builder()
                .status(status)
                .body(PaymentWebhookResponse.builder()
                        .success(success)
                        .message(message)
                        .transactionId(transactionId)
                        .orderCode(orderCode)
                        .build())
                .build();
    }

    private boolean matchesExactSecret(String candidate, String primaryToken, String backupToken) {
        if (!hasText(candidate)) {
            return false;
        }

        String trimmedCandidate = candidate.trim();
        return trimmedCandidate.equals(primaryToken)
                || (hasText(backupToken) && trimmedCandidate.equals(backupToken));
    }

    private boolean matchesAuthorizationHeader(String authHeader, String primaryToken, String backupToken) {
        if (!hasText(authHeader)) {
            return false;
        }

        String trimmedHeader = authHeader.trim();
        return trimmedHeader.contains(primaryToken)
                || (hasText(backupToken) && trimmedHeader.contains(backupToken));
    }

    private boolean matchesBodyToken(Object candidate, String primaryToken, String backupToken) {
        if (candidate == null) {
            return false;
        }

        String candidateText = String.valueOf(candidate).trim();
        if (candidateText.isEmpty()) {
            return false;
        }

        return candidateText.equals(primaryToken)
                || (hasText(backupToken) && candidateText.equals(backupToken));
    }

    private boolean hasText(String value) {
        return value != null && !value.trim().isEmpty();
    }
}

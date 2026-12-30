package sba.esneaker.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sba.esneaker.dto.mail.OrderConfirmationEmailData;
import sba.esneaker.dto.payment.ManualPaymentMatchRequest;
import sba.esneaker.dto.payment.PaymentReconciliationIgnoreRequest;
import sba.esneaker.dto.payment.PaymentReconciliationResponse;
import sba.esneaker.exception.ApiException;
import sba.esneaker.model.Order;
import sba.esneaker.model.PaymentReconciliationRecord;
import sba.esneaker.model.enums.OrderStatus;
import sba.esneaker.model.enums.PaymentMethod;
import sba.esneaker.model.enums.PaymentReconciliationReason;
import sba.esneaker.model.enums.PaymentReconciliationStatus;
import sba.esneaker.model.enums.PaymentStatus;
import sba.esneaker.repository.PaymentReconciliationRepository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentReconciliationService {

    private final PaymentReconciliationRepository paymentReconciliationRepository;
    private final PaymentOrderLookupService paymentOrderLookupService;
    private final PaymentEntityLookupService paymentEntityLookupService;
    private final BankTransferSettlementService bankTransferSettlementService;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper;

    @Transactional
    public void recordForManualReview(
            SePayService.SePayWebhookData data,
            Map<String, Object> body,
            PaymentReconciliationReason reason,
            String note
    ) {
        if (data.getTransactionId() == null || data.getTransactionId().isBlank()) {
            log.warn("Skipping reconciliation record because transaction id is missing. reason={}", reason);
            return;
        }

        PaymentReconciliationRecord record = paymentReconciliationRepository.findByTransactionRef(data.getTransactionId().trim())
                .orElseGet(PaymentReconciliationRecord::new);

        if (record.getStatus() == null) {
            record.setStatus(PaymentReconciliationStatus.OPEN);
        }

        record.setTransactionRef(data.getTransactionId().trim());
        record.setPaymentCode(trimToNull(data.getOrderCode()));
        record.setTransferAmount(data.getAmount() != null ? data.getAmount() : BigDecimal.ZERO);
        record.setTransferType(trimToNull(data.getTransferType()));
        record.setGateway(trimToNull(data.getGateway()));
        record.setAccountNumber(trimToNull(data.getAccountNumber()));
        record.setTransactionDate(trimToNull(data.getTransactionDate()));
        record.setReferenceCode(trimToNull(data.getReferenceCode()));
        record.setContent(trimToNull(data.getContent()));
        record.setDescription(trimToNull(data.getDescription()));
        record.setRawPayload(serializePayload(body));
        record.setReason(reason);

        if (record.getStatus() == PaymentReconciliationStatus.OPEN) {
            record.setMatchedOrderCode(null);
            record.setResolutionNote(trimToNull(note));
            record.setResolvedAt(null);
        }

        paymentReconciliationRepository.save(record);
    }

    @Transactional(readOnly = true)
    public Page<PaymentReconciliationResponse> getRecords(
            PaymentReconciliationStatus status,
            PaymentReconciliationReason reason,
            String keyword,
            Pageable pageable
    ) {
        return paymentReconciliationRepository.search(status, reason, normalizeKeyword(keyword), pageable)
                .map(this::toResponse);
    }

    @Transactional
    public PaymentReconciliationResponse matchRecord(
            Long id,
            ManualPaymentMatchRequest request,
            Long adminUserId,
            String ipAddress
    ) {
        PaymentReconciliationRecord record = paymentReconciliationRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "RECONCILIATION_NOT_FOUND", "Không tìm thấy khoản tiền cần đối soát"));

        ensureOpen(record);

        String requestedOrderCode = normalizeRequiredCode(request.getOrderCode());
        String canonicalOrderCode = paymentOrderLookupService.findCanonicalOrderCode(requestedOrderCode.replace("-", ""));
        if (canonicalOrderCode == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "Không tìm thấy đơn hàng để gán khoản tiền này");
        }

        Order order = paymentEntityLookupService.findOrderByOrderCodeForUpdate(canonicalOrderCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "Không tìm thấy đơn hàng để gán khoản tiền này"));

        validateOrder(order, record);

        try {
            bankTransferSettlementService.createPaidTransaction(
                    order,
                    record.getTransactionRef(),
                    record.getTransferAmount(),
                    "SEPAY_MANUAL_RECONCILIATION"
            );
        } catch (DataIntegrityViolationException exception) {
            throw new ApiException(HttpStatus.CONFLICT, "PAYMENT_ALREADY_PROCESSED", "Giao dịch này đã được ghi nhận trước đó");
        }

        bankTransferSettlementService.confirmPaidOrder(
                order,
                "Thanh toán đã được đối soát thủ công",
                OrderConfirmationEmailData.EmailType.PAYMENT_SUCCESS
        );

        record.setStatus(PaymentReconciliationStatus.MATCHED);
        record.setMatchedOrderCode(order.getOrderCode());
        record.setResolutionNote(trimToNull(request.getNote()));
        record.setResolvedAt(LocalDateTime.now());
        paymentReconciliationRepository.save(record);

        auditLogService.logActionAsync(
                "MANUAL_PAYMENT_MATCH",
                "PaymentReconciliationRecord",
                record.getId().toString(),
                record.getPaymentCode(),
                order.getOrderCode(),
                adminUserId,
                ipAddress
        );

        return toResponse(record);
    }

    @Transactional
    public PaymentReconciliationResponse ignoreRecord(
            Long id,
            PaymentReconciliationIgnoreRequest request,
            Long adminUserId,
            String ipAddress
    ) {
        PaymentReconciliationRecord record = paymentReconciliationRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "RECONCILIATION_NOT_FOUND", "Không tìm thấy khoản tiền cần đối soát"));

        ensureOpen(record);

        record.setStatus(PaymentReconciliationStatus.IGNORED);
        record.setResolutionNote(trimToNull(request.getNote()));
        record.setResolvedAt(LocalDateTime.now());
        paymentReconciliationRepository.save(record);

        auditLogService.logActionAsync(
                "IGNORE_PAYMENT_RECONCILIATION",
                "PaymentReconciliationRecord",
                record.getId().toString(),
                record.getReason().name(),
                record.getResolutionNote(),
                adminUserId,
                ipAddress
        );

        return toResponse(record);
    }

    private void ensureOpen(PaymentReconciliationRecord record) {
        if (record.getStatus() != PaymentReconciliationStatus.OPEN) {
            throw new ApiException(HttpStatus.CONFLICT, "RECONCILIATION_ALREADY_RESOLVED", "Khoản tiền này đã được xử lý trước đó");
        }
    }

    private void validateOrder(Order order, PaymentReconciliationRecord record) {
        if (order.getPaymentMethod() != PaymentMethod.BANK_TRANSFER) {
            throw new ApiException(HttpStatus.CONFLICT, "INVALID_PAYMENT_METHOD", "Chỉ có thể gán khoản tiền cho đơn chuyển khoản");
        }
        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new ApiException(HttpStatus.CONFLICT, "ORDER_CANCELLED", "Không thể gán khoản tiền vào đơn đã hủy");
        }
        if (order.getPaymentStatus() == PaymentStatus.PAID || order.getStatus() == OrderStatus.CONFIRMED) {
            throw new ApiException(HttpStatus.CONFLICT, "ORDER_ALREADY_SETTLED", "Đơn hàng này đã được thanh toán trước đó");
        }
        if (record.getTransferAmount() == null || record.getTransferAmount().compareTo(order.getTotalPrice()) < 0) {
            throw new ApiException(HttpStatus.CONFLICT, "INSUFFICIENT_AMOUNT", "Số tiền chuyển khoản chưa đủ để xác nhận đơn hàng này");
        }
    }

    private PaymentReconciliationResponse toResponse(PaymentReconciliationRecord record) {
        return PaymentReconciliationResponse.builder()
                .id(record.getId())
                .transactionRef(record.getTransactionRef())
                .paymentCode(record.getPaymentCode())
                .transferAmount(record.getTransferAmount())
                .transferType(record.getTransferType())
                .gateway(record.getGateway())
                .accountNumber(record.getAccountNumber())
                .transactionDate(record.getTransactionDate())
                .referenceCode(record.getReferenceCode())
                .content(record.getContent())
                .description(record.getDescription())
                .rawPayload(record.getRawPayload())
                .reason(record.getReason())
                .status(record.getStatus())
                .matchedOrderCode(record.getMatchedOrderCode())
                .resolutionNote(record.getResolutionNote())
                .resolvedAt(record.getResolvedAt())
                .createdAt(record.getCreatedAt())
                .updatedAt(record.getUpdatedAt())
                .build();
    }

    private String serializePayload(Map<String, Object> body) {
        try {
            return objectMapper.writeValueAsString(body);
        } catch (JsonProcessingException exception) {
            log.warn("Failed to serialize SePay payload", exception);
            return String.valueOf(body);
        }
    }

    private String normalizeKeyword(String keyword) {
        if (keyword == null) {
            return null;
        }
        String trimmed = keyword.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String normalizeRequiredCode(String orderCode) {
        String normalized = trimToNull(orderCode);
        if (normalized == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_ORDER_CODE", "Mã đơn hàng không được để trống");
        }
        return normalized.toUpperCase();
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}

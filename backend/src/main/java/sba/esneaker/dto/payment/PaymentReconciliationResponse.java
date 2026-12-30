package sba.esneaker.dto.payment;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import sba.esneaker.model.enums.PaymentReconciliationReason;
import sba.esneaker.model.enums.PaymentReconciliationStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentReconciliationResponse {
    private Long id;
    private String transactionRef;
    private String paymentCode;
    private BigDecimal transferAmount;
    private String transferType;
    private String gateway;
    private String accountNumber;
    private String transactionDate;
    private String referenceCode;
    private String content;
    private String description;
    private String rawPayload;
    private PaymentReconciliationReason reason;
    private PaymentReconciliationStatus status;
    private String matchedOrderCode;
    private String resolutionNote;
    private LocalDateTime resolvedAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

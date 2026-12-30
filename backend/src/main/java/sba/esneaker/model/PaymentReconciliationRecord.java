package sba.esneaker.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Lob;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import sba.esneaker.model.enums.PaymentReconciliationReason;
import sba.esneaker.model.enums.PaymentReconciliationStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payment_reconciliation_records")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentReconciliationRecord extends BaseEntity {

    @Column(name = "transaction_ref", nullable = false, unique = true, length = 100)
    private String transactionRef;

    @Column(name = "payment_code", length = 100)
    private String paymentCode;

    @Column(name = "transfer_amount", nullable = false)
    private BigDecimal transferAmount;

    @Column(name = "transfer_type", length = 20)
    private String transferType;

    @Column(name = "gateway", length = 100)
    private String gateway;

    @Column(name = "account_number", length = 50)
    private String accountNumber;

    @Column(name = "transaction_date", length = 40)
    private String transactionDate;

    @Column(name = "reference_code", length = 100)
    private String referenceCode;

    @Lob
    @Column(name = "content", columnDefinition = "LONGTEXT")
    private String content;

    @Lob
    @Column(name = "description", columnDefinition = "LONGTEXT")
    private String description;

    @Lob
    @Column(name = "raw_payload", columnDefinition = "LONGTEXT")
    private String rawPayload;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    private PaymentReconciliationReason reason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private PaymentReconciliationStatus status = PaymentReconciliationStatus.OPEN;

    @Column(name = "matched_order_code", length = 50)
    private String matchedOrderCode;

    @Lob
    @Column(name = "resolution_note", columnDefinition = "LONGTEXT")
    private String resolutionNote;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;
}

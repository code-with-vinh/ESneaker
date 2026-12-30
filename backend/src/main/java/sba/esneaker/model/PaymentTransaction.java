package sba.esneaker.model;

import jakarta.persistence.Cacheable;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.Cache;
import org.hibernate.annotations.CacheConcurrencyStrategy;
import org.hibernate.annotations.NaturalId;
import org.hibernate.annotations.NaturalIdCache;
import sba.esneaker.model.enums.PaymentMethod;
import sba.esneaker.model.enums.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payment_transactions")
@Cacheable
@Cache(usage = CacheConcurrencyStrategy.READ_WRITE, region = "payment-transaction")
@NaturalIdCache(region = "payment-transaction-natural-id")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentTransaction extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @NaturalId(mutable = false)
    @Column(name = "transaction_ref", unique = true)
    private String transactionRef; // Transaction ID from payment provider

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentMethod paymentMethod;

    @Column(nullable = false)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    @Builder.Default
    private PaymentStatus status = PaymentStatus.UNPAID;

    @Column(name = "payment_time")
    private LocalDateTime paymentTime;

    @Column(name = "gateway_response_code")
    private String gatewayResponseCode;

    @Version
    @Column(name = "version")
    private Long version;
}

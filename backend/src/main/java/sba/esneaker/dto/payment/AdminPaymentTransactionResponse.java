package sba.esneaker.dto.payment;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import sba.esneaker.model.enums.PaymentMethod;
import sba.esneaker.model.enums.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminPaymentTransactionResponse {
    private Long id;
    private String transactionRef;
    private String orderCode;
    private PaymentMethod paymentMethod;
    private BigDecimal amount;
    private PaymentStatus status;
    private LocalDateTime paymentTime;
    private String gatewayResponseCode;
    private LocalDateTime createdAt;
}

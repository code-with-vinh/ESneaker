package sba.esneaker.dto.payment;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.http.HttpStatus;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentWebhookResult {
    private HttpStatus status;
    private PaymentWebhookResponse body;
}

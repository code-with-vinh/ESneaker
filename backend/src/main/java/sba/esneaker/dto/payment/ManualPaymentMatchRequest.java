package sba.esneaker.dto.payment;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ManualPaymentMatchRequest {
    @NotBlank(message = "Mã đơn hàng không được để trống")
    private String orderCode;
    private String note;
}

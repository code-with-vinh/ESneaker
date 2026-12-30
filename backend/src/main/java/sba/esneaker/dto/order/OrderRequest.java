package sba.esneaker.dto.order;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import sba.esneaker.model.enums.PaymentMethod;

import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class OrderRequest {
    private String shippingAddress;
    private PaymentMethod paymentMethod;
    private String note;
    private String voucherCode;
    private List<OrderDetailRequest> items;
}

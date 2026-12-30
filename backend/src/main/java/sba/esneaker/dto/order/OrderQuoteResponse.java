package sba.esneaker.dto.order;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import sba.esneaker.model.enums.PaymentMethod;
import sba.esneaker.model.enums.VoucherType;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderQuoteResponse {
    private Integer totalItems;
    private PaymentMethod paymentMethod;
    private BigDecimal subtotal;
    private BigDecimal shippingFee;
    private BigDecimal productDiscount;
    private BigDecimal shippingDiscount;
    private BigDecimal discount;
    private BigDecimal finalTotal;
    private AppliedVoucherSummary voucher;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AppliedVoucherSummary {
        private String code;
        private VoucherType type;
    }
}

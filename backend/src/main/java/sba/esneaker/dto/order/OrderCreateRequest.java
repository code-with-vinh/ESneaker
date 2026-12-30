package sba.esneaker.dto.order;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;
import sba.esneaker.model.enums.PaymentMethod;

import java.util.List;

@Data
public class OrderCreateRequest {
    @NotBlank
    private String fullName;

    @NotBlank
    private String phone;

    @NotBlank
    private String shippingAddress;

    @NotBlank
    private String email;

    private String note;

    @NotNull
    private PaymentMethod paymentMethod;

    private String voucherCode;

    // GHN address fields for shipping fee
    private Integer toDistrictId;
    private String toWardCode;
    private java.math.BigDecimal shippingFee; // calculated by frontend via /api/ghn/shipping-fee

    // Tùng (P5) chỉ nhận danh sách item để tính tiền, không cần quan tâm Cart của P4
    @NotEmpty(message = "Đơn hàng phải có ít nhất một sản phẩm")
    private List<OrderItemRequest> items;

    @Data
    public static class OrderItemRequest {
        @NotNull
        private Long productVariantId;
        @NotNull
        @Positive
        private Integer quantity;
    }
}

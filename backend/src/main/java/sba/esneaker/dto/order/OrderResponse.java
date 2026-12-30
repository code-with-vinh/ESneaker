package sba.esneaker.dto.order;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import sba.esneaker.model.enums.OrderStatus;
import sba.esneaker.model.enums.PaymentMethod;
import sba.esneaker.model.enums.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class OrderResponse {
    private Long id;
    private String orderCode;
    private BigDecimal totalPrice;
    private OrderStatus status;
    private PaymentMethod paymentMethod;
    private PaymentStatus paymentStatus;
    private String fullName;
    private String phone;
    private String email;
    private String shippingAddress;
    private Integer toDistrictId;
    private String toWardCode;
    private BigDecimal shippingFee;
    private String trackingNumber;
    private String voucherCode;
    private String note;
    private LocalDateTime createdAt;
    private UserSummary user;
    private List<OrderDetailSummary> orderDetails;
    // URL thanh toán (VNPay/Momo) nếu có
    private String paymentUrl;

    @Data
    @Builder
    @AllArgsConstructor
    @NoArgsConstructor
    public static class UserSummary {
        private Long id;
        private String fullName;
        private String phone;
        private String email;
    }

    @Data
    @Builder
    @AllArgsConstructor
    @NoArgsConstructor
    public static class OrderDetailSummary {
        private Long id;
        private Integer quantity;
        private BigDecimal price;
        private ProductVariantSummary productVariant;
    }

    @Data
    @Builder
    @AllArgsConstructor
    @NoArgsConstructor
    public static class ProductVariantSummary {
        private Long id;
        private String size;
        private String color;
        private String sku;
        private ProductSummary product;
    }

    @Data
    @Builder
    @AllArgsConstructor
    @NoArgsConstructor
    public static class ProductSummary {
        private Long id;
        private String name;
        private String slug;
        private String thumbnail;
        private List<ProductImageSummary> images;
    }

    @Data
    @Builder
    @AllArgsConstructor
    @NoArgsConstructor
    public static class ProductImageSummary {
        private Long id;
        private String url;
        private boolean isPrimary;
    }
}

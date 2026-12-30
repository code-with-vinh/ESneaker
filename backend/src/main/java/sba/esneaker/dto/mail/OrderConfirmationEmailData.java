package sba.esneaker.dto.mail;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderConfirmationEmailData {
    private EmailType emailType;
    private String recipientEmail;
    private String recipientName;
    private String orderCode;
    private LocalDateTime createdAt;
    private String paymentMethod;
    private String paymentStatus;
    private String orderStatus;
    private BigDecimal subtotal;
    private BigDecimal shippingFee;
    private BigDecimal discountAmount;
    private String voucherCode;
    private BigDecimal totalPrice;
    private String phone;
    private String shippingAddress;
    private String note;
    private String trackingNumber;
    private List<Item> items;

    public enum EmailType {
        ORDER_CONFIRMED,
        ORDER_DELIVERED,
        PAYMENT_SUCCESS
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Item {
        private String productName;
        private String size;
        private String color;
        private Integer quantity;
        private BigDecimal price;
        private String imageUrl;
    }
}

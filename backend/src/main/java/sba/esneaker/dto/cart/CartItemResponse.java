package sba.esneaker.dto.cart;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CartItemResponse {
    private Long id;
    private Long variantId;
    private String productName;
    private String variantName; // Ví dụ: "Size 42 - Trắng"
    private String thumbnail;
    private java.math.BigDecimal price;
    private Integer quantity;
    private java.math.BigDecimal subTotal; // price * quantity
}
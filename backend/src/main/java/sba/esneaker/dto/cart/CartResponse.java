package sba.esneaker.dto.cart;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class CartResponse {
    private Long id;
    private List<CartItemResponse> items;
    private java.math.BigDecimal totalAmount; // Tổng tiền cả giỏ
    private Integer totalItems; // Tổng số lượng món
}

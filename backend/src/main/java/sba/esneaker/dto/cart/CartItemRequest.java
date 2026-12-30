package sba.esneaker.dto.cart;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CartItemRequest {
    @NotNull
    private Long productVariantId;

    @Min(1)
    private Integer quantity;
}

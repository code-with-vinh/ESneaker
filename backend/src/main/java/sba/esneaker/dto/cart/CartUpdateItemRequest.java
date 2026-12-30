package sba.esneaker.dto.cart;

import jakarta.validation.constraints.Min;
import lombok.Data;

@Data
public class CartUpdateItemRequest {
    @Min(0)
    private Integer quantity;
}

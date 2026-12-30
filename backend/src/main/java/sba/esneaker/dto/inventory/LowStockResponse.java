package sba.esneaker.dto.inventory;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LowStockResponse {
    private Long variantId;
    private String sku;
    private String productName;
    private String size;
    private String color;
    private Integer stockQuantity;
    private Integer threshold;
}


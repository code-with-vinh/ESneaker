package sba.esneaker.dto.product;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ProductVariantResponse {
    private Long id;
    private String size;
    private String color;
    private Integer stockQuantity;
    private String sku;
}

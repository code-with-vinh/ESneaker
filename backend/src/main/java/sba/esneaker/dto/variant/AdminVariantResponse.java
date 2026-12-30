package sba.esneaker.dto.variant;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import sba.esneaker.model.enums.ProductStatus;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminVariantResponse {
    private Long id;
    private String productName;
    private String sku;
    private String size;
    private String color;
    private Integer stockQuantity;
    private ProductStatus status;
}



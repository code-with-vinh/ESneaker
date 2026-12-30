package sba.esneaker.dto.product;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ProductVariantRequest {
    private Long id;
    @NotBlank
    private String size;
    private String color;
    @Min(0)
    private Integer stock;
    private String sku;
}

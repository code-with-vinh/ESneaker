package sba.esneaker.dto.product;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
public class ProductUpdateRequest {
    @NotBlank
    private String name;
    private String description;
    @NotNull
    private BigDecimal price;
    private BigDecimal promotionalPrice;
    private String thumbnail;
    @NotNull
    private Long categoryId;
    @NotNull
    private Long brandId;
    private List<ProductVariantRequest> variants;
}

package sba.esneaker.dto.product;

import lombok.Builder;
import lombok.Data;
import sba.esneaker.model.Brand;
import sba.esneaker.model.Category;
import sba.esneaker.model.ProductVariant;
import sba.esneaker.model.enums.ProductStatus;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class ProductResponse {
    private Long id;
    private String name;
    private String slug;
    private String description;
    private BigDecimal price;
    private BigDecimal promotionalPrice;
    private String thumbnail;
    private ProductStatus status;
    private Long categoryId;
    private String categoryName;
    private Long brandId;
    private String brandName;
    private Integer totalStock;
    private List<ProductVariantResponse> variants;
    private List<String> images;
}

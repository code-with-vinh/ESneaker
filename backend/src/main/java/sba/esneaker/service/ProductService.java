package sba.esneaker.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import sba.esneaker.dto.product.ProductCreateRequest;
import sba.esneaker.dto.product.ProductResponse;

import sba.esneaker.dto.product.ProductUpdateRequest;

public interface ProductService {
    ProductResponse createProduct(ProductCreateRequest request);
    Page<ProductResponse> getAllProducts(String keyword, Long categoryId, Long brandId, java.math.BigDecimal minPrice, java.math.BigDecimal maxPrice, Pageable pageable);
    ProductResponse getProductBySlug(String slug);
    ProductResponse updateProduct(Long id, ProductUpdateRequest request);
    void deleteProduct(Long id);
}

package sba.esneaker.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import sba.esneaker.dto.product.*;
import sba.esneaker.service.ProductImageService;
import sba.esneaker.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
@Tag(name = "Product Management", description = "APIs for managing products")
public class ProductController {

    private final ProductService productService;
    private final ProductImageService productImageService;

    @GetMapping
    @Operation(summary = "Get all products", description = "Retrieve a paginated list of products with optional filtering by keyword, category, and brand.")
    public ResponseEntity<Page<ProductResponse>> getAllProducts(
            @Parameter(description = "Search keyword for product name") @RequestParam(required = false) String keyword,
            @Parameter(description = "Filter by Category ID") @RequestParam(required = false) Long categoryId,
            @Parameter(description = "Filter by Brand ID") @RequestParam(required = false) Long brandId,
            @Parameter(description = "Filter by minimum price") @RequestParam(required = false) java.math.BigDecimal minPrice,
            @Parameter(description = "Filter by maximum price") @RequestParam(required = false) java.math.BigDecimal maxPrice,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int limit
    ) {
        Pageable pageable = PageRequest.of(page, limit, Sort.by("createdAt").descending());
        return ResponseEntity.ok(productService.getAllProducts(keyword, categoryId, brandId, minPrice, maxPrice, pageable));
    }

    @GetMapping("/{slug}")
    public ResponseEntity<ProductResponse> getProductBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(productService.getProductBySlug(slug));
    }

    @GetMapping("/image/{id}")
    public ResponseEntity<List<ProductImageResponse>> getProductImage(@PathVariable Long id){
        List<ProductImageResponse> img = productImageService.getProductImageById(id);
        return ResponseEntity.ok(img);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('MANAGER', 'STAFF')")
    @Operation(summary = "Create a new product", description = "Admin only. Creates a new product with variants.")
    public ResponseEntity<ProductResponse> createProduct(@RequestBody @Valid ProductCreateRequest request) {
        return ResponseEntity.ok(productService.createProduct(request));
    }

    @PostMapping("save-images/batch")
    @PreAuthorize("hasAnyRole('MANAGER', 'STAFF')")
    public void saveProductImage(@RequestBody List<ProductImageRequest> req){
        for(ProductImageRequest r: req){
            if(r != null){
                productImageService.createProductImage(r.getUrl(), r.getProductId());
            }
        }
    }


    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('MANAGER', 'STAFF')")
    @Operation(summary = "Update an existing product", description = "Admin only. Updates product info and price. Price changes are audit-logged.")
    public ResponseEntity<ProductResponse> updateProduct(
            @Parameter(description = "Product ID") @PathVariable Long id,
            @RequestBody @Valid ProductUpdateRequest request
    ) {
        return ResponseEntity.ok(productService.updateProduct(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<?> deleteProduct(@PathVariable Long id) {
        productService.deleteProduct(id);
        return ResponseEntity.ok().build();
    }
}

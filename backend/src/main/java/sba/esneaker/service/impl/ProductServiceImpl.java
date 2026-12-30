package sba.esneaker.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sba.esneaker.dto.product.ProductCreateRequest;
import sba.esneaker.dto.product.ProductResponse;
import sba.esneaker.dto.product.ProductVariantResponse;
import sba.esneaker.dto.product.ProductVariantRequest;
import sba.esneaker.model.Brand;
import sba.esneaker.model.Category;
import sba.esneaker.model.Product;
import sba.esneaker.model.ProductVariant;
import sba.esneaker.model.enums.ProductStatus;
import sba.esneaker.dto.product.ProductUpdateRequest;
import sba.esneaker.repository.BrandRepository;
import sba.esneaker.repository.CategoryRepository;
import sba.esneaker.repository.ProductRepository;
import sba.esneaker.service.AuditLogService;
import sba.esneaker.service.ProductService;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;
    private final AuditLogService auditLogService;

    @Override
    @Transactional
    public ProductResponse createProduct(ProductCreateRequest request) {
        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new RuntimeException("Category not found"));
        Brand brand = brandRepository.findById(request.getBrandId())
                .orElseThrow(() -> new RuntimeException("Brand not found"));

        String slug = generateSlug(request.getName());

        Product product = Product.builder()
                .name(request.getName())
                .slug(slug)
                .description(request.getDescription())
                .price(request.getPrice())
                .promotionalPrice(request.getPromotionalPrice())
                .thumbnail(request.getThumbnail())
                .status(ProductStatus.ACTIVE)
                .category(category)
                .brand(brand)
                .build();

        if (request.getVariants() != null && !request.getVariants().isEmpty()) {
            List<ProductVariant> variants = request.getVariants().stream()
                .map(vReq -> ProductVariant.builder()
                        .product(product)
                        .size(vReq.getSize())
                        .color(vReq.getColor())
                        .stockQuantity(vReq.getStock() != null ? vReq.getStock() : 0)
                        .sku(vReq.getSku() != null && !vReq.getSku().isBlank() ? vReq.getSku() : UUID.randomUUID().toString().substring(0, 8))
                        .build())
                .toList();
            product.getVariants().addAll(variants);
        }

        Product savedProduct = productRepository.save(product);
        return mapToResponse(savedProduct);
    }

    @Override
    public Page<ProductResponse> getAllProducts(String keyword, Long categoryId, Long brandId, java.math.BigDecimal minPrice, java.math.BigDecimal maxPrice, Pageable pageable) {
        Page<Product> productPage = productRepository.filterProducts(keyword, categoryId, brandId, minPrice, maxPrice, pageable);
        return productPage.map(this::mapToResponse);
    }

    @Override
    public ProductResponse getProductBySlug(String slug) {
        Product product = productRepository.findBySlug(slug)
                .orElseThrow(() -> new RuntimeException("Product not found"));
        return mapToResponse(product);
    }

    @Override
    @Transactional
    public ProductResponse updateProduct(Long id, ProductUpdateRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new RuntimeException("Category not found"));
        Brand brand = brandRepository.findById(request.getBrandId())
                .orElseThrow(() -> new RuntimeException("Brand not found"));

        // Audit Pricing logic
        logPriceChangeIfAny(product, request.getPrice(), request.getPromotionalPrice());

        // Audit Info logic (e.g Name)
        if (!Objects.equals(product.getName(), request.getName())) {
            auditLogService.logActionAsync("UPDATE_PRODUCT_INFO", "Product", String.valueOf(product.getId()),
                    "Name: " + product.getName(), "Name: " + request.getName(), 1L /*
                                                                                    * TODO: integrate spring security to
                                                                                    * get user ID
                                                                                    */, "127.0.0.1");
            product.setName(request.getName());
            product.setSlug(generateSlug(request.getName())); // Optionally regenerate slug on name change
        }

        product.setDescription(request.getDescription());
        product.setThumbnail(request.getThumbnail());
        product.setPrice(request.getPrice());
        product.setPromotionalPrice(request.getPromotionalPrice());
        product.setCategory(category);
        product.setBrand(brand);

        // Update variants
        if (request.getVariants() != null) {
            List<ProductVariantRequest> inputVariants = request.getVariants();
            List<ProductVariant> existingVariants = product.getVariants();

            // Xóa các variant không còn trong danh sách request
            List<Long> inputVariantIds = inputVariants.stream()
                    .filter(v -> v.getId() != null)
                    .map(ProductVariantRequest::getId)
                    .toList();
            existingVariants.removeIf(v -> v.getId() != null && !inputVariantIds.contains(v.getId()));

            // Cập nhật hoặc Thêm mới
            for (ProductVariantRequest vReq : inputVariants) {
                if (vReq.getId() != null) {
                    ProductVariant existingVariant = existingVariants.stream()
                            .filter(v -> v.getId().equals(vReq.getId()))
                            .findFirst()
                            .orElse(null);
                    if (existingVariant != null) {
                        existingVariant.setSize(vReq.getSize());
                        existingVariant.setColor(vReq.getColor());
                        existingVariant.setStockQuantity(vReq.getStock() != null ? vReq.getStock() : 0);
                        if (vReq.getSku() != null && !vReq.getSku().isBlank()) {
                            existingVariant.setSku(vReq.getSku());
                        }
                    }
                } else {
                    existingVariants.add(ProductVariant.builder()
                            .product(product)
                            .size(vReq.getSize())
                            .color(vReq.getColor())
                            .stockQuantity(vReq.getStock() != null ? vReq.getStock() : 0)
                            .sku(vReq.getSku() != null && !vReq.getSku().isBlank() ? vReq.getSku() : UUID.randomUUID().toString().substring(0, 8))
                            .build());
                }
            }
        }

        Product savedProduct = productRepository.save(product);
        return mapToResponse(savedProduct);
    }

    private void logPriceChangeIfAny(Product product, BigDecimal newPrice, BigDecimal newPromotionalPrice) {
        if (product.getPrice().compareTo(newPrice) != 0) {
            auditLogService.logActionAsync("UPDATE_PRICE", "Product", String.valueOf(product.getId()),
                    product.getPrice().toString(), newPrice.toString(), 1L, "127.0.0.1");
        }

        BigDecimal oldPromo = product.getPromotionalPrice();
        if (oldPromo == null && newPromotionalPrice != null) {
            auditLogService.logActionAsync("UPDATE_PROMO_PRICE", "Product", String.valueOf(product.getId()),
                    "null", newPromotionalPrice.toString(), 1L, "127.0.0.1");
        } else if (oldPromo != null && newPromotionalPrice == null) {
            auditLogService.logActionAsync("UPDATE_PROMO_PRICE", "Product", String.valueOf(product.getId()),
                    oldPromo.toString(), "null", 1L, "127.0.0.1");
        } else if (oldPromo != null && newPromotionalPrice != null && oldPromo.compareTo(newPromotionalPrice) != 0) {
            auditLogService.logActionAsync("UPDATE_PROMO_PRICE", "Product", String.valueOf(product.getId()),
                    oldPromo.toString(), newPromotionalPrice.toString(), 1L, "127.0.0.1");
        }
    }

    @Override
    public void deleteProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));
        productRepository.delete(product);
    }

    private String generateSlug(String name) {
        String slug = name.toLowerCase().replaceAll("[^a-z0-9\\s-]", "").replaceAll("\\s+", "-");
        return slug + "-" + System.currentTimeMillis();
    }

    private ProductResponse mapToResponse(Product product) {
        List<ProductVariantResponse> variantResponses = product.getVariants() != null
                ? product.getVariants().stream()
                        .map(v -> ProductVariantResponse.builder()
                                .id(v.getId())
                                .size(v.getSize())
                                .color(v.getColor())
                                .stockQuantity(v.getStockQuantity())
                                .sku(v.getSku())
                                .build())
                        .toList()
                : List.of();

        int totalStock = variantResponses.stream()
                .mapToInt(v -> v.getStockQuantity() != null ? v.getStockQuantity() : 0)
                .sum();

        return ProductResponse.builder()
                .id(product.getId())
                .name(product.getName())
                .slug(product.getSlug())
                .description(product.getDescription())
                .price(product.getPrice())
                .promotionalPrice(product.getPromotionalPrice())
                .thumbnail(product.getThumbnail())
                .status(product.getStatus())
                .categoryId(product.getCategory() != null ? product.getCategory().getId() : null)
                .categoryName(product.getCategory() != null ? product.getCategory().getName() : null)
                .brandId(product.getBrand() != null ? product.getBrand().getId() : null)
                .brandName(product.getBrand() != null ? product.getBrand().getName() : null)
                .totalStock(totalStock)
                .variants(variantResponses)
                .images(product.getImages() != null ? product.getImages().stream().map(image -> image.getUrl()).toList()
                        : List.of())
                .build();
    }
}

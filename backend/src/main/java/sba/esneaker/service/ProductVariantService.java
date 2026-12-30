package sba.esneaker.service;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.data.domain.Page;
import sba.esneaker.dto.variant.*;

import java.util.List;

public interface ProductVariantService {

    // Get all variants for a product
    List<VariantResponse> getVariantsByProductId(Long productId);

    // Get variants for product detail page (by slug)
    ProductVariantsResponse getVariantsByProductSlug(String slug);

    // Get all variants for admin table
   Page<AdminVariantResponse> getAllVariantsForAdmin(String search, String status, org.springframework.data.domain.Pageable pageable);

    // Create new variant (SKU)
    VariantResponse createVariant(VariantCreateRequest request, Long userId, String ipAddress);

    // Update variant
    VariantResponse updateVariant(Long id, VariantUpdateRequest request, Long userId, String ipAddress);

    // Delete variant
    void deleteVariant(Long id, Long userId, String ipAddress);

    // Reserve stock (used when creating order)
    void reserveStock(Long variantId, Integer quantity);

    // Release stock (used when canceling order)
    void releaseStock(Long variantId, Integer quantity);

    // Export stock to Excel
    void exportStockToExcel(HttpServletResponse response);

    // Import stock from Excel
    void importStockFromExcel(org.springframework.web.multipart.MultipartFile file, String type, Long userId, String ipAddress);
}


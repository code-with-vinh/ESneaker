package sba.esneaker.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import sba.esneaker.dto.variant.*;
import sba.esneaker.security.CustomUserDetails;
import sba.esneaker.service.ProductVariantService;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Product Variant Management", description = "APIs for managing product variants (SKU)")
public class ProductVariantController {

    private final ProductVariantService variantService;

    @GetMapping("/products/id/{productId}/variants")
    @Operation(summary = "Get all variants of a product by ID", description = "Retrieve all size and color variants for a specific product by ID")
    public ResponseEntity<List<VariantResponse>> getVariantsByProductId(
            @Parameter(description = "Product ID") @PathVariable Long productId) {
        return ResponseEntity.ok(variantService.getVariantsByProductId(productId));
    }

    @GetMapping("/products/slug/{slug}/variants")
    @Operation(summary = "Get variants by product slug", description = "For product detail page - includes product info and all variants")
    public ResponseEntity<ProductVariantsResponse> getVariantsByProductSlug(
            @Parameter(description = "Product slug") @PathVariable String slug) {
        return ResponseEntity.ok(variantService.getVariantsByProductSlug(slug));
    }

    @GetMapping("/admin/variants")
    @PreAuthorize("hasAnyRole('MANAGER', 'STAFF')")
    @Operation(summary = "Get all variants for admin", description = "Admin only. Returns all variants with pagination and search")
    public ResponseEntity<org.springframework.data.domain.Page<AdminVariantResponse>> getAllVariantsForAdmin(
            @RequestParam(required = false, defaultValue = "") String search,
            @RequestParam(required = false, defaultValue = "ALL") String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        org.springframework.data.domain.Pageable pageable = org.springframework.data.domain.PageRequest.of(page, size);
        return ResponseEntity.ok(variantService.getAllVariantsForAdmin(search, status, pageable));
    }

    @PostMapping("/admin/variants")
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Create new variant (SKU)", description = "Admin only. Create a new product variant with size, color, and stock")
    public ResponseEntity<VariantResponse> createVariant(
            @RequestBody @Valid VariantCreateRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest httpRequest) {

        Long userId = userDetails.getUser().getId();
        String ipAddress = getClientIp(httpRequest);

        return ResponseEntity.ok(variantService.createVariant(request, userId, ipAddress));
    }

    @PutMapping("/admin/variants/{id}")
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Update variant", description = "Admin only. Update variant size, color, or stock quantity")
    public ResponseEntity<VariantResponse> updateVariant(
            @Parameter(description = "Variant ID") @PathVariable Long id,
            @RequestBody @Valid VariantUpdateRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest httpRequest) {

        Long userId = userDetails.getUser().getId();
        String ipAddress = getClientIp(httpRequest);

        return ResponseEntity.ok(variantService.updateVariant(id, request, userId, ipAddress));
    }

    @DeleteMapping("/admin/variants/{id}")
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Delete variant", description = "Admin only. Delete a product variant")
    public ResponseEntity<Void> deleteVariant(
            @Parameter(description = "Variant ID") @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest httpRequest) {

        Long userId = userDetails.getUser().getId();
        String ipAddress = getClientIp(httpRequest);

        variantService.deleteVariant(id, userId, ipAddress);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/admin/variants/export-stock")
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Export stock to Excel", description = "Admin only. Export all product variants stock to an Excel file")
    public void exportStockToExcel(jakarta.servlet.http.HttpServletResponse response) {
        variantService.exportStockToExcel(response);
    }

    @PostMapping(value = "/admin/variants/import-stock", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Import stock from Excel", description = "Admin only. type: IMPORT (add), EXPORT (subtract), ADJUST (set exact). Default: ADJUST")
    public ResponseEntity<String> importStockFromExcel(
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file,
            @RequestParam(value = "type", defaultValue = "ADJUST") String type,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest httpRequest) {

        Long userId = userDetails.getUser().getId();
        String ipAddress = getClientIp(httpRequest);

        variantService.importStockFromExcel(file, type, userId, ipAddress);
        return ResponseEntity.ok("Import successful");
    }

    private String getClientIp(HttpServletRequest request) {
        String xForwardedFor = request.getHeader("X-Forwarded-For");
        if (xForwardedFor != null && !xForwardedFor.isEmpty()) {
            return xForwardedFor.split(",")[0];
        }
        return request.getRemoteAddr();
    }
}


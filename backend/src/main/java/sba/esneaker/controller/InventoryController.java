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
import sba.esneaker.dto.inventory.*;
import sba.esneaker.security.CustomUserDetails;
import sba.esneaker.service.InventoryService;

import java.util.List;

@RestController
@RequestMapping("/api/admin/inventory")
@PreAuthorize("hasRole('MANAGER')")
@RequiredArgsConstructor
@Tag(name = "Inventory Management", description = "APIs for inventory operations (import, export, adjust)")
public class InventoryController {

    private final InventoryService inventoryService;

    @PostMapping("/import")
    @Operation(summary = "Import stock", description = "Admin only. Import stock from supplier - increases inventory")
    public ResponseEntity<Void> importStock(
            @RequestBody @Valid ImportStockRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest httpRequest) {

        Long userId = userDetails.getUser().getId();
        String ipAddress = getClientIp(httpRequest);

        inventoryService.importStock(request, userId, ipAddress);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/export")
    @Operation(summary = "Export stock", description = "Admin only. Manual export - decreases inventory")
    public ResponseEntity<Void> exportStock(
            @RequestBody @Valid ExportStockRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest httpRequest) {

        Long userId = userDetails.getUser().getId();
        String ipAddress = getClientIp(httpRequest);

        inventoryService.exportStock(request, userId, ipAddress);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/adjust")
    @Operation(summary = "Adjust stock", description = "Admin only. Adjust inventory to specific amount (for inventory check)")
    public ResponseEntity<Void> adjustStock(
            @RequestBody @Valid AdjustStockRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest httpRequest) {

        Long userId = userDetails.getUser().getId();
        String ipAddress = getClientIp(httpRequest);

        inventoryService.adjustStock(request, userId, ipAddress);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/low-stock")
    @Operation(summary = "Get low stock alerts", description = "Admin only. Returns variants with stock below threshold")
    public ResponseEntity<List<LowStockResponse>> getLowStock(
            @Parameter(description = "Stock threshold (default: 10)")
            @RequestParam(required = false) Integer threshold) {

        return ResponseEntity.ok(inventoryService.getLowStock(threshold));
    }

    private String getClientIp(HttpServletRequest request) {
        String xForwardedFor = request.getHeader("X-Forwarded-For");
        if (xForwardedFor != null && !xForwardedFor.isEmpty()) {
            return xForwardedFor.split(",")[0];
        }
        return request.getRemoteAddr();
    }
}


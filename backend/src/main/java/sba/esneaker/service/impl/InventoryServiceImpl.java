package sba.esneaker.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sba.esneaker.dto.inventory.*;
import sba.esneaker.model.ProductVariant;
import sba.esneaker.repository.ProductVariantRepository;
import sba.esneaker.service.AuditLogService;
import sba.esneaker.service.InventoryService;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class InventoryServiceImpl implements InventoryService {

    private final ProductVariantRepository variantRepository;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper;

    private static final Integer DEFAULT_LOW_STOCK_THRESHOLD = 10;

    @Override
    @Transactional
    public void importStock(ImportStockRequest request, Long userId, String ipAddress) {
        ProductVariant variant = variantRepository.findById(request.getVariantId())
                .orElseThrow(() -> new RuntimeException("Variant not found with id: " + request.getVariantId()));

        Integer oldStock = variant.getStockQuantity();
        Integer newStock = oldStock + request.getQuantity();

        variant.setStockQuantity(newStock);
        variantRepository.save(variant);

        // Create audit log
        Map<String, Object> changeData = new HashMap<>();
        changeData.put("variantId", variant.getId());
        changeData.put("sku", variant.getSku());
        changeData.put("oldStock", oldStock);
        changeData.put("newStock", newStock);
        changeData.put("quantity", request.getQuantity());
        changeData.put("note", request.getNote());

        try {
            String changeJson = objectMapper.writeValueAsString(changeData);
            auditLogService.logActionAsync("IMPORT_STOCK", "ProductVariant",
                    variant.getId().toString(), oldStock.toString(), changeJson, userId, ipAddress);
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize import data for audit log", e);
        }

        log.info("Imported {} units to variant {} (SKU: {}). Old stock: {}, New stock: {}",
                request.getQuantity(), variant.getId(), variant.getSku(), oldStock, newStock);
    }

    @Override
    @Transactional
    public void exportStock(ExportStockRequest request, Long userId, String ipAddress) {
        ProductVariant variant = variantRepository.findById(request.getVariantId())
                .orElseThrow(() -> new RuntimeException("Variant not found with id: " + request.getVariantId()));

        Integer oldStock = variant.getStockQuantity();

        if (oldStock < request.getQuantity()) {
            throw new RuntimeException("Not enough stock for variant: " + variant.getSku() +
                    ". Available: " + oldStock + ", Required: " + request.getQuantity());
        }

        Integer newStock = oldStock - request.getQuantity();
        variant.setStockQuantity(newStock);
        variantRepository.save(variant);

        // Create audit log
        Map<String, Object> changeData = new HashMap<>();
        changeData.put("variantId", variant.getId());
        changeData.put("sku", variant.getSku());
        changeData.put("oldStock", oldStock);
        changeData.put("newStock", newStock);
        changeData.put("quantity", request.getQuantity());
        changeData.put("note", request.getNote());

        try {
            String changeJson = objectMapper.writeValueAsString(changeData);
            auditLogService.logActionAsync("EXPORT_STOCK", "ProductVariant",
                    variant.getId().toString(), oldStock.toString(), changeJson, userId, ipAddress);
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize export data for audit log", e);
        }

        log.info("Exported {} units from variant {} (SKU: {}). Old stock: {}, New stock: {}",
                request.getQuantity(), variant.getId(), variant.getSku(), oldStock, newStock);
    }

    @Override
    @Transactional
    public void adjustStock(AdjustStockRequest request, Long userId, String ipAddress) {
        ProductVariant variant = variantRepository.findById(request.getVariantId())
                .orElseThrow(() -> new RuntimeException("Variant not found with id: " + request.getVariantId()));

        Integer oldStock = variant.getStockQuantity();
        Integer newStock = request.getNewStock();

        variant.setStockQuantity(newStock);
        variantRepository.save(variant);

        // Create audit log
        Map<String, Object> changeData = new HashMap<>();
        changeData.put("variantId", variant.getId());
        changeData.put("sku", variant.getSku());
        changeData.put("oldStock", oldStock);
        changeData.put("newStock", newStock);
        changeData.put("difference", newStock - oldStock);
        changeData.put("reason", request.getReason());

        try {
            String changeJson = objectMapper.writeValueAsString(changeData);
            auditLogService.logActionAsync("ADJUST_STOCK", "ProductVariant",
                    variant.getId().toString(), oldStock.toString(), changeJson, userId, ipAddress);
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize adjust data for audit log", e);
        }

        log.info("Adjusted stock for variant {} (SKU: {}). Old stock: {}, New stock: {}, Reason: {}",
                variant.getId(), variant.getSku(), oldStock, newStock, request.getReason());
    }

    @Override
    public List<LowStockResponse> getLowStock(Integer threshold) {
        Integer actualThreshold = threshold != null ? threshold : DEFAULT_LOW_STOCK_THRESHOLD;

        List<ProductVariant> lowStockVariants = variantRepository.findLowStockVariantsWithProduct(actualThreshold);

        return lowStockVariants.stream()
                .map(variant -> LowStockResponse.builder()
                        .variantId(variant.getId())
                        .sku(variant.getSku())
                        .productName(variant.getProduct().getName())
                        .size(variant.getSize())
                        .color(variant.getColor())
                        .stockQuantity(variant.getStockQuantity())
                        .threshold(actualThreshold)
                        .build())
                .collect(Collectors.toList());
    }
}


package sba.esneaker.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sba.esneaker.dto.variant.*;
import sba.esneaker.model.Product;
import sba.esneaker.model.ProductVariant;
import sba.esneaker.repository.ProductRepository;
import sba.esneaker.repository.ProductVariantRepository;
import sba.esneaker.service.AuditLogService;
import sba.esneaker.service.ProductVariantService;

import java.io.IOException;
import java.io.InputStream;
import java.util.Iterator;
import java.util.List;
import java.util.stream.Collectors;

import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.web.multipart.MultipartFile;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProductVariantServiceImpl implements ProductVariantService {

    private final ProductVariantRepository variantRepository;
    private final ProductRepository productRepository;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper;

    @Override
    public List<VariantResponse> getVariantsByProductId(Long productId) {
        List<ProductVariant> variants = variantRepository.findByProductId(productId);
        return variants.stream()
                .map(this::mapToVariantResponse)
                .collect(Collectors.toList());
    }

    @Override
    public ProductVariantsResponse getVariantsByProductSlug(String slug) {
        Product product = productRepository.findBySlug(slug)
                .orElseThrow(() -> new RuntimeException("Product not found with slug: " + slug));

        List<VariantResponse> variants = variantRepository.findByProductId(product.getId())
                .stream()
                .map(this::mapToVariantResponse)
                .collect(Collectors.toList());

        return ProductVariantsResponse.builder()
                .productId(product.getId())
                .name(product.getName())
                .variants(variants)
                .build();
    }

    @Override
    public Page<AdminVariantResponse> getAllVariantsForAdmin(String search, String status, org.springframework.data.domain.Pageable pageable) {
        org.springframework.data.domain.Page<ProductVariant> variants = variantRepository.searchVariantsForAdmin(
                search,
                status,
                10, // Assuming DEFAULT_LOW_STOCK_THRESHOLD is 10
                pageable);
        return variants.map(this::mapToAdminVariantResponse);
    }

    @Override
    @Transactional
    public VariantResponse createVariant(VariantCreateRequest request, Long userId, String ipAddress) {
        if (variantRepository.existsBySku(request.getSku())) {
            throw new RuntimeException("SKU already exists: " + request.getSku());
        }

        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new RuntimeException("Product not found with id: " + request.getProductId()));

        ProductVariant variant = ProductVariant.builder()
                .product(product)
                .size(request.getSize())
                .color(request.getColor())
                .sku(request.getSku())
                .stockQuantity(request.getStockQuantity())
                .build();

        ProductVariant savedVariant = variantRepository.save(variant);

        try {
            String newValue = objectMapper.writeValueAsString(savedVariant);
            auditLogService.logActionAsync("CREATE", "ProductVariant",
                    savedVariant.getId().toString(), null, newValue, userId, ipAddress);
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize variant for audit log", e);
        }

        return mapToVariantResponse(savedVariant);
    }

    @Override
    @Transactional
    public VariantResponse updateVariant(Long id, VariantUpdateRequest request, Long userId, String ipAddress) {
        ProductVariant variant = variantRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Variant not found with id: " + id));

        String oldValue = null;
        try {
            oldValue = objectMapper.writeValueAsString(variant);
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize variant for audit log", e);
        }

        if (request.getSize() != null) {
            variant.setSize(request.getSize());
        }
        if (request.getColor() != null) {
            variant.setColor(request.getColor());
        }
        if (request.getStockQuantity() != null) {
            variant.setStockQuantity(request.getStockQuantity());
        }

        ProductVariant updatedVariant = variantRepository.save(variant);

        try {
            String newValue = objectMapper.writeValueAsString(updatedVariant);
            auditLogService.logActionAsync("UPDATE", "ProductVariant",
                    updatedVariant.getId().toString(), oldValue, newValue, userId, ipAddress);
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize variant for audit log", e);
        }

        return mapToVariantResponse(updatedVariant);
    }

    @Override
    @Transactional
    public void deleteVariant(Long id, Long userId, String ipAddress) {
        ProductVariant variant = variantRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Variant not found with id: " + id));

        String oldValue = null;
        try {
            oldValue = objectMapper.writeValueAsString(variant);
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize variant for audit log", e);
        }

        variantRepository.delete(variant);

        auditLogService.logActionAsync("DELETE", "ProductVariant",
                id.toString(), oldValue, null, userId, ipAddress);
    }

    @Override
    @Transactional
    public void reserveStock(Long variantId, Integer quantity) {
        ProductVariant variant = variantRepository.findById(variantId)
                .orElseThrow(() -> new RuntimeException("Variant not found with id: " + variantId));

        if (variant.getStockQuantity() < quantity) {
            throw new RuntimeException("Not enough stock for variant: " + variant.getSku() +
                    ". Available: " + variant.getStockQuantity() + ", Required: " + quantity);
        }

        variant.setStockQuantity(variant.getStockQuantity() - quantity);
        variantRepository.save(variant);

        log.info("Reserved {} units of variant {} (SKU: {}). Remaining stock: {}",
                quantity, variantId, variant.getSku(), variant.getStockQuantity());
    }

    @Override
    @Transactional
    public void releaseStock(Long variantId, Integer quantity) {
        ProductVariant variant = variantRepository.findById(variantId)
                .orElseThrow(() -> new RuntimeException("Variant not found with id: " + variantId));

        variant.setStockQuantity(variant.getStockQuantity() + quantity);
        variantRepository.save(variant);

        log.info("Released {} units of variant {} (SKU: {}). New stock: {}",
                quantity, variantId, variant.getSku(), variant.getStockQuantity());
    }



    @Override
    public void exportStockToExcel(HttpServletResponse response) {
        List<ProductVariant> variants = variantRepository.findAll();

        try (Workbook workbook = new XSSFWorkbook()) {
            Sheet sheet = workbook.createSheet("Stock Inventory");

            // Header style
            CellStyle headerStyle = workbook.createCellStyle();
            headerStyle.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerStyle.setFont(headerFont);

            // Headers
            String[] headers = {"Product Name", "SKU", "Size", "Color", "Stock Quantity"};
            Row headerRow = sheet.createRow(0);
            for (int i = 0; i < headers.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(headers[i]);
                cell.setCellStyle(headerStyle);
            }

            // Data
            int rowIdx = 1;
            for (ProductVariant variant : variants) {
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(variant.getProduct().getName());
                row.createCell(1).setCellValue(variant.getSku());
                row.createCell(2).setCellValue(variant.getSize());
                row.createCell(3).setCellValue(variant.getColor());
                row.createCell(4).setCellValue(variant.getStockQuantity());
            }

            // Resize columns
            for (int i = 0; i < headers.length; i++) {
                sheet.autoSizeColumn(i);
            }

            response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            response.setHeader("Content-Disposition", "attachment; filename=stock_inventory.xlsx");

            workbook.write(response.getOutputStream());
        } catch (IOException e) {
            log.error("Failed to export stock to Excel", e);
            throw new RuntimeException("Failed to export stock to Excel: " + e.getMessage());
        }
    }

    @Override
    @Transactional
    public void importStockFromExcel(MultipartFile file, String type, Long userId, String ipAddress) {
        // type: IMPORT (cộng thêm), EXPORT (trừ bớt), ADJUST (chốt số thực tế)
        String resolvedType = (type != null && !type.isBlank()) ? type.toUpperCase() : "ADJUST";
        DataFormatter dataFormatter = new DataFormatter();
        try (InputStream is = file.getInputStream(); Workbook workbook = new XSSFWorkbook(is)) {
            Sheet sheet = workbook.getSheetAt(0);
            for (int i = 1; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (row == null) continue;

                String productName = dataFormatter.formatCellValue(row.getCell(0)).trim();
                String sku = dataFormatter.formatCellValue(row.getCell(1)).trim();
                String size = dataFormatter.formatCellValue(row.getCell(2)).trim();
                String color = dataFormatter.formatCellValue(row.getCell(3)).trim();
                String stockStr = dataFormatter.formatCellValue(row.getCell(4)).trim();

                if (sku.isEmpty() || stockStr.isEmpty()) {
                    log.warn("Skipping row {} due to missing SKU or Stock Quantity.", i + 1);
                    continue;
                }

                int quantity;
                try {
                    quantity = Integer.parseInt(stockStr);
                } catch (NumberFormatException e) {
                    log.warn("Skipping row {} due to invalid Stock Quantity: {}", i + 1, stockStr);
                    continue;
                }

                ProductVariant variant = variantRepository.findBySku(sku).orElse(null);

                if (variant != null) {
                    int oldQuantity = variant.getStockQuantity();
                    int newQuantity;
                    switch (resolvedType) {
                        case "IMPORT" -> newQuantity = oldQuantity + quantity;
                        case "EXPORT" -> {
                            if (oldQuantity < quantity) {
                                log.warn("Skipping row {}: SKU {} not enough stock (have {}, need {}).", i + 1, sku, oldQuantity, quantity);
                                continue;
                            }
                            newQuantity = oldQuantity - quantity;
                        }
                        default -> newQuantity = quantity; // ADJUST
                    }
                    variant.setStockQuantity(newQuantity);
                    variantRepository.save(variant);

                    auditLogService.logActionAsync(
                            resolvedType + "_STOCK_EXCEL",
                            "ProductVariant",
                            variant.getId().toString(),
                            String.valueOf(oldQuantity),
                            String.valueOf(newQuantity),
                            userId,
                            ipAddress
                    );
                } else if (!resolvedType.equals("EXPORT") && !productName.isEmpty()) {
                    Product product = productRepository.findByName(productName).orElse(null);
                    if (product == null) {
                        log.warn("Skipping row {}: Product '{}' not found.", i + 1, productName);
                        continue;
                    }
                    ProductVariant newVariant = ProductVariant.builder()
                            .product(product)
                            .sku(sku)
                            .size(size.isEmpty() ? "N/A" : size)
                            .color(color.isEmpty() ? "N/A" : color)
                            .stockQuantity(quantity)
                            .build();
                    ProductVariant saved = variantRepository.save(newVariant);
                    auditLogService.logActionAsync(
                            "CREATE_VARIANT_EXCEL",
                            "ProductVariant",
                            saved.getId().toString(),
                            null,
                            String.valueOf(quantity),
                            userId,
                            ipAddress
                    );
                } else {
                    log.warn("Skipping row {}: SKU {} not found.", i + 1, sku);
                }
            }
        } catch (IOException e) {
            log.error("Failed to process Excel file", e);
            throw new RuntimeException("Lỗi xử lý file Excel: " + e.getMessage());
        }
    }

    private VariantResponse mapToVariantResponse(ProductVariant variant) {
        return VariantResponse.builder()
                .id(variant.getId())
                .size(variant.getSize())
                .color(variant.getColor())
                .sku(variant.getSku())
                .stockQuantity(variant.getStockQuantity())
                .build();
    }

    private AdminVariantResponse mapToAdminVariantResponse(ProductVariant variant) {
        return AdminVariantResponse.builder()
                .id(variant.getId())
                .productName(variant.getProduct().getName())
                .sku(variant.getSku())
                .size(variant.getSize())
                .color(variant.getColor())
                .stockQuantity(variant.getStockQuantity())
                .status(variant.getProduct().getStatus())
                .build();
    }

}


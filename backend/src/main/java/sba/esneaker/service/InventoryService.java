package sba.esneaker.service;

import sba.esneaker.dto.inventory.*;

import java.util.List;

public interface InventoryService {

    // Import stock
    void importStock(ImportStockRequest request, Long userId, String ipAddress);

    // Export stock
    void exportStock(ExportStockRequest request, Long userId, String ipAddress);

    // Adjust stock
    void adjustStock(AdjustStockRequest request, Long userId, String ipAddress);

    // Get low stock alerts
    List<LowStockResponse> getLowStock(Integer threshold);
}


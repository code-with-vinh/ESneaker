package sba.esneaker.controller.admin;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import sba.esneaker.model.enums.OrderStatus;
import sba.esneaker.model.enums.PaymentMethod;
import sba.esneaker.repository.OrderRepository;
import sba.esneaker.repository.ProductRepository;
import sba.esneaker.repository.UserRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Year;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/dashboard")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
public class AdminDashboardController {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getDashboardStats() {
        Map<String, Object> stats = new HashMap<>();
        
        BigDecimal totalRevenue = orderRepository.sumTotalRevenue();
        stats.put("totalRevenue", totalRevenue != null ? totalRevenue : BigDecimal.ZERO);
        
        stats.put("totalOrders", orderRepository.count());
        stats.put("pendingOrders", orderRepository.countByStatus(OrderStatus.PENDING));
        stats.put("totalProducts", productRepository.count());
        stats.put("totalUsers", userRepository.count());
        
        // Mocking trend values for now
        stats.put("revenueTrend", 15.5);
        stats.put("ordersTrend", 5.2);
        
        long totalOrdersCount = orderRepository.count();
        long deliveredCount = orderRepository.countByStatus(OrderStatus.DELIVERED);
        double deliveredRate = totalOrdersCount > 0 ? (deliveredCount * 100.0 / totalOrdersCount) : 0.0;
        stats.put("deliveredRate", Math.round(deliveredRate * 10.0) / 10.0);
        stats.put("deliveredRateTrend", 2.1);
        
        BigDecimal avgOrderValue = totalOrdersCount > 0 && totalRevenue != null
            ? totalRevenue.divide(BigDecimal.valueOf(totalOrdersCount), RoundingMode.HALF_UP)
            : BigDecimal.ZERO;
        stats.put("avgOrderValue", avgOrderValue);
        stats.put("avgValueTrend", 1.8);
        
        return ResponseEntity.ok(stats);
    }

    @GetMapping("/revenue")
    public ResponseEntity<List<Map<String, Object>>> getRevenueStats() {
        int currentYear = Year.now().getValue();
        List<Object[]> results = orderRepository.getRevenueByMonth(currentYear);
        
        Map<Integer, BigDecimal> monthMap = new HashMap<>();
        for (int i=1; i<=12; i++) monthMap.put(i, BigDecimal.ZERO);
        
        for (Object[] row : results) {
            if (row[0] != null && row[1] != null) {
                int month = ((Number) row[0]).intValue();
                BigDecimal revenue = new BigDecimal(row[1].toString());
                monthMap.put(month, revenue);
            }
        }
        
        String[] monthNames = {"Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"};
        List<Map<String, Object>> response = new ArrayList<>();
        for (int i=1; i<=12; i++) {
            Map<String, Object> map = new HashMap<>();
            map.put("name", monthNames[i-1]);
            map.put("revenue", monthMap.get(i));
            response.add(map);
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping("/order-status")
    public ResponseEntity<List<Map<String, Object>>> getOrderStatusStats() {
        List<Object[]> results = orderRepository.countByStatusGrouped();
        List<Map<String, Object>> response = new ArrayList<>();
        for (Object[] row : results) {
            if (row[0] != null && row[1] != null) {
                OrderStatus status = (OrderStatus) row[0];
                Long count = ((Number) row[1]).longValue();
                Map<String, Object> map = new HashMap<>();
                map.put("name", status.name());
                map.put("value", count);
                response.add(map);
            }
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping("/payment-method")
    public ResponseEntity<List<Map<String, Object>>> getPaymentMethodStats() {
        List<Object[]> results = orderRepository.countByPaymentMethodGrouped();
        List<Map<String, Object>> response = new ArrayList<>();
        for (Object[] row : results) {
            if (row[0] != null && row[1] != null) {
                PaymentMethod pm = (PaymentMethod) row[0];
                Long count = ((Number) row[1]).longValue();
                Map<String, Object> map = new HashMap<>();
                map.put("name", pm.name());
                map.put("value", count);
                response.add(map);
            }
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping("/top-products")
    public ResponseEntity<List<Map<String, Object>>> getTopProducts() {
        Pageable topFive = PageRequest.of(0, 5);
        List<Object[]> results = orderRepository.getTopSellingProducts(topFive);
        List<Map<String, Object>> response = new java.util.ArrayList<>();
        long idCounter = 1;
        for (Object[] row : results) {
            if (row[0] != null && row[1] != null && row[2] != null) {
                String name = (String) row[0];
                Long sales = ((Number) row[1]).longValue();
                BigDecimal revenue = new BigDecimal(row[2].toString());
                Map<String, Object> map = new HashMap<>();
                map.put("id", idCounter++);
                map.put("name", name);
                map.put("sales", sales);
                map.put("revenue", revenue);
                response.add(map);
            }
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> exportData() {
        List<sba.esneaker.model.Order> orders = orderRepository.findAll();
        StringBuilder csv = new StringBuilder();
        // Header
        csv.append("Order Code,Date,Customer,Email,Phone,Status,Payment Method,Total Amount,Tracking Code\n");

        for (sba.esneaker.model.Order order : orders) {
            String q = "\"";
            csv.append(order.getOrderCode()).append(",");
            csv.append(order.getCreatedAt() != null ? order.getCreatedAt() : "").append(",");
            String name = order.getUser() != null && order.getUser().getFullName() != null 
                            ? order.getUser().getFullName() : (order.getFullName() != null ? order.getFullName() : "");
            csv.append(q).append(name.replace("\"", "\"\"")).append(q).append(",");
            String email = order.getUser() != null && order.getUser().getEmail() != null 
                            ? order.getUser().getEmail() : (order.getEmail() != null ? order.getEmail() : "");
            csv.append(email).append(",");
            String phone = order.getUser() != null && order.getUser().getPhone() != null 
                            ? order.getUser().getPhone() : (order.getPhone() != null ? order.getPhone() : "");
            csv.append(phone).append(",");
            csv.append(order.getStatus()).append(",");
            csv.append(order.getPaymentMethod()).append(",");
            csv.append(order.getTotalPrice()).append(",");
            String tracking = order.getTrackingNumber() != null ? order.getTrackingNumber() : "";
            csv.append(q).append(tracking.replace("\"", "\"\"")).append(q).append("\n");
        }

        byte[] bytes = csv.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"reports.csv\"")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(bytes);
    }
}

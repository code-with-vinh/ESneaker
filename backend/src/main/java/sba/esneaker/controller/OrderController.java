package sba.esneaker.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import sba.esneaker.dto.order.OrderCreateRequest;
import sba.esneaker.dto.order.OrderQuoteResponse;
import sba.esneaker.dto.order.OrderResponse;
import sba.esneaker.model.Order;
import sba.esneaker.repository.OrderRepository;
import sba.esneaker.security.CustomUserDetails;
import sba.esneaker.service.OrderService;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;
    private final OrderRepository orderRepository;

    @PostMapping("/quote")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<OrderQuoteResponse> quoteOrder(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestHeader(value = "X-Session-ID", required = false) String sessionId,
            @RequestBody @Valid OrderCreateRequest request) {
        return ResponseEntity.ok(orderService.quoteOrder(userDetails != null ? userDetails.getUser() : null, sessionId, request));
    }

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<OrderResponse> createOrder(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestHeader(value = "X-Session-ID", required = false) String sessionId,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @RequestBody @Valid OrderCreateRequest request) {
        Order order = orderService.createOrder(
                userDetails != null ? userDetails.getUser() : null,
                sessionId,
                idempotencyKey,
                request
        );
        return ResponseEntity.ok(orderService.toOrderResponse(order));
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Page<OrderResponse>> getMyOrders(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int limit) {
        Pageable pageable = PageRequest.of(page, limit, Sort.by("createdAt").descending());
        return ResponseEntity.ok(orderService.getMyOrdersForUser(userDetails.getUser().getId(), pageable));
    }

    @GetMapping("/{code}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<OrderResponse> getOrderByCode(
            @PathVariable String code,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        Order order = orderRepository.findByOrderCode(code)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));
        
        boolean isAdmin = userDetails.getUser().getRole() == sba.esneaker.model.enums.Role.ROLE_ADMIN;
        boolean isOwner = order.getUser() != null && order.getUser().getId().equals(userDetails.getUser().getId());

        if (!isAdmin && !isOwner) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không có quyền xem đơn hàng này");
        }
        
        return ResponseEntity.ok(orderService.toOrderResponse(order));
    }

    @GetMapping("/admin/all")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<Page<Order>> getAllOrdersAdmin(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int limit) {
        Pageable pageable = PageRequest.of(page, limit, Sort.by("createdAt").descending());
        return ResponseEntity.ok(orderService.getAllOrders(pageable));
    }

    @PatchMapping("/admin/{code}/status")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<Order> updateOrderStatus(
            @PathVariable String code,
            @RequestBody @Valid sba.esneaker.dto.order.OrderStatusUpdateRequest request) {
        return ResponseEntity.ok(orderService.updateOrderStatus(code, request.getStatus()));
    }

    @PutMapping("/admin/{code}/tracking-code")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<Order> updateTrackingCode(
            @PathVariable String code,
            @RequestBody java.util.Map<String, String> payload) {
        String trackingCode = payload.get("trackingCode");
        return ResponseEntity.ok(orderService.updateTrackingCode(code, trackingCode));
    }

    @PostMapping("/{code}/cancel")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<OrderResponse> cancelOrder(
            @PathVariable String code,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        Order order = orderService.cancelOrder(code, userDetails.getUser());
        return ResponseEntity.ok(orderService.toOrderResponse(order));
    }
}

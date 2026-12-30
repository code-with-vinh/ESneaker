package sba.esneaker.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import sba.esneaker.dto.order.OrderCreateRequest;
import sba.esneaker.dto.order.OrderQuoteResponse;
import sba.esneaker.dto.order.OrderResponse;
import sba.esneaker.model.Order;
import sba.esneaker.model.User;
import sba.esneaker.model.enums.OrderStatus;

public interface OrderService {
    OrderQuoteResponse quoteOrder(User user, String sessionId, OrderCreateRequest request);

    Order createOrder(User user, String sessionId, String idempotencyKey, OrderCreateRequest request);

    Page<Order> getAllOrders(Pageable pageable);

    Page<OrderResponse> getMyOrdersForUser(Long userId, Pageable pageable);

    Order updateOrderStatus(String orderCode, OrderStatus status);

    Order cancelOrder(String orderCode, User user);

    Order cancelOrderBySystem(String orderCode, String cancellationReason);

    Order updateTrackingCode(String orderCode, String trackingCode);

    OrderResponse toOrderResponse(Order order);
}

package sba.esneaker.component;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import sba.esneaker.model.Order;
import sba.esneaker.model.enums.OrderStatus;
import sba.esneaker.model.enums.PaymentMethod;
import sba.esneaker.repository.OrderRepository;
import sba.esneaker.service.OrderService;

import java.time.LocalDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class OrderCleanupScheduler {

    private final OrderRepository orderRepository;
    private final OrderService orderService;

    /**
     * Chạy mỗi phút 1 lần để kiểm tra và hủy các đơn hàng quá hạn thanh toán (5
     * phút)
     */
    @Scheduled(fixedRate = 60000)
    @Transactional
    public void cancelExpiredOrders() {
        LocalDateTime cutoff = LocalDateTime.now().minusMinutes(5);
        List<Order> expiredOrders = orderRepository.findByStatusAndPaymentMethodAndCreatedAtBefore(
                OrderStatus.PENDING,
                PaymentMethod.BANK_TRANSFER,
                cutoff
        );

        if (expiredOrders.isEmpty()) {
            return;
        }

        log.info("Found {} expired pending orders to cancel", expiredOrders.size());

        for (Order order : expiredOrders) {
            try {
                log.info("Cancelling expired order: {}", order.getOrderCode());
                orderService.cancelOrderBySystem(
                        order.getOrderCode(),
                        "Hệ thống tự động hủy do quá hạn thanh toán 5 phút."
                );
            } catch (Exception e) {
                log.error("Failed to cancel order {}: {}", order.getOrderCode(), e.getMessage());
            }
        }
    }
}

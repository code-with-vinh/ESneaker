package sba.esneaker.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import sba.esneaker.dto.mail.OrderConfirmationEmailData;
import sba.esneaker.model.Order;
import sba.esneaker.model.PaymentTransaction;
import sba.esneaker.model.Product;
import sba.esneaker.model.ProductVariant;
import sba.esneaker.model.enums.OrderStatus;
import sba.esneaker.model.enums.PaymentMethod;
import sba.esneaker.model.enums.PaymentStatus;
import sba.esneaker.repository.OrderRepository;
import sba.esneaker.repository.PaymentTransactionRepository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class BankTransferSettlementService {

    private final OrderRepository orderRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final CartService cartService;
    private final MailService mailService;

    @Transactional
    public PaymentTransaction createPaidTransaction(
            Order order,
            String transactionRef,
            BigDecimal amount,
            String gatewayResponseCode
    ) {
        PaymentTransaction paymentTransaction = PaymentTransaction.builder()
                .order(order)
                .transactionRef(transactionRef)
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .amount(amount)
                .status(PaymentStatus.PAID)
                .paymentTime(LocalDateTime.now())
                .gatewayResponseCode(gatewayResponseCode)
                .build();
        return paymentTransactionRepository.saveAndFlush(paymentTransaction);
    }

    @Transactional
    public void confirmPaidOrder(
            Order order,
            String websocketMessage,
            OrderConfirmationEmailData.EmailType emailType
    ) {
        order.setStatus(OrderStatus.CONFIRMED);
        order.setPaymentStatus(PaymentStatus.PAID);
        orderRepository.save(order);

        if (order.getUser() != null) {
            cartService.removeOrderedItems(order.getUser(), null, order.getOrderDetails());
        }

        runAfterCommit(() -> {
            notifyPaymentSuccess(order, websocketMessage);
            sendOrderEmail(order, emailType);
        });
    }

    private void notifyPaymentSuccess(Order order, String websocketMessage) {
        try {
            messagingTemplate.convertAndSend("/topic/orders", Map.of(
                    "type", "PAYMENT_SUCCESS",
                    "orderCode", order.getOrderCode(),
                    "orderId", order.getOrderCode(),
                    "oldStatus", "PENDING",
                    "newStatus", "CONFIRMED",
                    "message", websocketMessage
            ));
        } catch (Exception exception) {
            log.warn("Payment success websocket failed for order {}", order.getOrderCode(), exception);
        }
    }

    private void sendOrderEmail(Order order, OrderConfirmationEmailData.EmailType emailType) {
        try {
            mailService.sendOrderStatusEmail(buildOrderEmailData(order, emailType));
        } catch (Exception exception) {
            log.warn("Payment success mail failed for order {}", order.getOrderCode(), exception);
        }
    }

    private void runAfterCommit(Runnable action) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            action.run();
            return;
        }

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                action.run();
            }
        });
    }

    private OrderConfirmationEmailData buildOrderEmailData(
            Order order,
            OrderConfirmationEmailData.EmailType emailType
    ) {
        String recipientEmail = order.getEmail();
        if (recipientEmail == null && order.getUser() != null) {
            recipientEmail = order.getUser().getEmail();
        }

        String recipientName = order.getFullName();
        if (recipientName == null && order.getUser() != null) {
            recipientName = order.getUser().getFullName();
        }

        List<OrderConfirmationEmailData.Item> items = order.getOrderDetails() == null ? List.of() : order.getOrderDetails().stream()
                .map(detail -> {
                    ProductVariant variant = detail.getProductVariant();
                    Product product = variant != null ? variant.getProduct() : null;
                    String imageUrl = product != null && product.getThumbnail() != null && !product.getThumbnail().isBlank()
                            ? product.getThumbnail()
                            : "https://placehold.co/100";

                    return OrderConfirmationEmailData.Item.builder()
                            .productName(product != null ? product.getName() : "Sản phẩm")
                            .size(variant != null ? variant.getSize() : "")
                            .color(variant != null ? variant.getColor() : "")
                            .quantity(detail.getQuantity())
                            .price(detail.getPrice())
                            .imageUrl(imageUrl)
                            .build();
                })
                .toList();

        BigDecimal subtotal = items.stream()
                .map(item -> {
                    BigDecimal unitPrice = item.getPrice() != null ? item.getPrice() : BigDecimal.ZERO;
                    Integer quantity = item.getQuantity() != null ? item.getQuantity() : 0;
                    return unitPrice.multiply(BigDecimal.valueOf(quantity));
                })
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal shippingFee = order.getShippingFee() != null ? order.getShippingFee() : BigDecimal.ZERO;
        BigDecimal totalPrice = order.getTotalPrice() != null ? order.getTotalPrice() : BigDecimal.ZERO;
        BigDecimal discountAmount = subtotal.add(shippingFee).subtract(totalPrice).max(BigDecimal.ZERO);

        return OrderConfirmationEmailData.builder()
                .emailType(emailType)
                .recipientEmail(recipientEmail)
                .recipientName(recipientName != null ? recipientName : "Khách hàng")
                .orderCode(order.getOrderCode())
                .createdAt(order.getCreatedAt())
                .paymentMethod(order.getPaymentMethod() != null ? order.getPaymentMethod().name() : "")
                .paymentStatus(order.getPaymentStatus() != null ? order.getPaymentStatus().name() : "")
                .orderStatus(order.getStatus() != null ? order.getStatus().name() : "")
                .subtotal(subtotal)
                .shippingFee(shippingFee)
                .discountAmount(discountAmount)
                .voucherCode(order.getVoucherCode())
                .totalPrice(totalPrice)
                .phone(order.getPhone())
                .shippingAddress(order.getShippingAddress())
                .note(order.getNote())
                .trackingNumber(order.getTrackingNumber() != null ? order.getTrackingNumber() : order.getGhnOrderCode())
                .items(items)
                .build();
    }
}

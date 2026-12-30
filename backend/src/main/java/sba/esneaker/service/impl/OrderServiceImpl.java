package sba.esneaker.service.impl;

import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import sba.esneaker.dto.mail.OrderConfirmationEmailData;
import sba.esneaker.dto.order.OrderCreateRequest;
import sba.esneaker.dto.order.OrderQuoteResponse;
import sba.esneaker.dto.order.OrderResponse;
import sba.esneaker.exception.ApiException;
import sba.esneaker.model.Cart;
import sba.esneaker.model.CartItem;
import sba.esneaker.model.Order;
import sba.esneaker.model.OrderDetail;
import sba.esneaker.model.Product;
import sba.esneaker.model.ProductImage;
import sba.esneaker.model.ProductVariant;
import sba.esneaker.model.User;
import sba.esneaker.model.Voucher;
import sba.esneaker.model.enums.OrderStatus;
import sba.esneaker.model.enums.PaymentMethod;
import sba.esneaker.model.enums.PaymentStatus;
import sba.esneaker.model.enums.VoucherType;
import sba.esneaker.repository.OrderRepository;
import sba.esneaker.repository.ProductVariantRepository;
import sba.esneaker.service.CartService;
import sba.esneaker.service.GhnService;
import sba.esneaker.service.MailService;
import sba.esneaker.service.OrderService;
import sba.esneaker.service.VoucherService;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class OrderServiceImpl implements OrderService {

    private final OrderRepository orderRepository;
    private final ProductVariantRepository productVariantRepository;
    private final VoucherService voucherService;
    private final SimpMessagingTemplate messagingTemplate;
    private final MailService mailService;
    private final CartService cartService;
    private final GhnService ghnService;
    private final EntityManager entityManager;

    @Override
    @Transactional(readOnly = true)
    public OrderQuoteResponse quoteOrder(User user, String sessionId, OrderCreateRequest request) {
        CheckoutContext context = buildCheckoutContext(user, sessionId, request, false);
        ResolvedCheckoutItems resolvedItems = resolveCheckoutItems(context.cartItems(), false, null);
        CheckoutTotals totals = calculateCheckoutTotals(request, resolvedItems, context.appliedVoucher());

        return OrderQuoteResponse.builder()
                .totalItems(resolvedItems.totalQuantity())
                .paymentMethod(request.getPaymentMethod())
                .subtotal(resolvedItems.subtotal())
                .shippingFee(totals.shippingFee())
                .productDiscount(totals.productDiscount())
                .shippingDiscount(totals.shippingDiscount())
                .discount(totals.totalDiscount())
                .finalTotal(totals.finalTotal())
                .voucher(context.appliedVoucher() != null
                        ? OrderQuoteResponse.AppliedVoucherSummary.builder()
                        .code(context.normalizedVoucherCode())
                        .type(context.appliedVoucher().getType())
                        .build()
                        : null)
                .build();
    }

    @Override
    @Transactional
    public Order createOrder(User user, String sessionId, String idempotencyKey, OrderCreateRequest request) {
        String normalizedIdempotencyKey = normalizeIdempotencyKey(idempotencyKey);
        Order existingOrder = findExistingOrderByIdempotencyKey(user, normalizedIdempotencyKey);
        if (existingOrder != null) {
            return existingOrder;
        }

        CheckoutContext context = buildCheckoutContext(user, sessionId, request, true);
        Order order = buildPendingOrder(context, request, normalizedIdempotencyKey);

        Order duplicateOrder = reserveIdempotencyKey(order, normalizedIdempotencyKey);
        if (duplicateOrder != null) {
            return duplicateOrder;
        }

        ResolvedCheckoutItems resolvedItems = resolveCheckoutItems(context.cartItems(), true, order);
        CheckoutTotals totals = calculateCheckoutTotals(request, resolvedItems, context.appliedVoucher());
        applyTotals(order, resolvedItems, totals);
        voucherService.incrementUsage(context.appliedVoucher());

        Order savedOrder = orderRepository.save(order);
        scheduleOrderCreatedNotifications(savedOrder);
        clearCartIfSettled(savedOrder, context.user(), sessionId);
        return savedOrder;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Order> getAllOrders(Pageable pageable) {
        return orderRepository.findAll(pageable);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<OrderResponse> getMyOrdersForUser(Long userId, Pageable pageable) {
        return orderRepository.findByUserId(userId, pageable).map(this::toOrderResponse);
    }

    @Override
    @Transactional
    public Order updateOrderStatus(String orderCode, OrderStatus status) {
        Order order = orderRepository.findByOrderCodeForUpdate(orderCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "Không tìm thấy đơn hàng: " + orderCode));

        if (status == OrderStatus.CANCELLED) {
            ensureOrderCanBeCancelled(order);
            return cancelOrderInternal(order, "Đơn hàng bị hủy bởi quản trị viên.");
        }

        order.setStatus(status);
        if (status == OrderStatus.DELIVERED && order.getPaymentStatus() == PaymentStatus.UNPAID) {
            order.setPaymentStatus(PaymentStatus.PAID);
        }

        Order savedOrder = orderRepository.save(order);
        scheduleStatusNotifications(savedOrder, status);
        return savedOrder;
    }

    @Override
    @Transactional
    public Order cancelOrder(String orderCode, User user) {
        Order order = orderRepository.findByOrderCodeForUpdate(orderCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "Không tìm thấy đơn hàng: " + orderCode));
        boolean isAdmin = user.getRole() == sba.esneaker.model.enums.Role.ROLE_ADMIN;
        boolean isOwner = order.getUser() != null && order.getUser().getId().equals(user.getId());

        if (!isAdmin && !isOwner) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ORDER_FORBIDDEN", "Bạn không có quyền thao tác với đơn hàng này");
        }

        ensureOrderCanBeCancelled(order);
        return cancelOrderInternal(order, null);
    }

    @Override
    @Transactional
    public Order cancelOrderBySystem(String orderCode, String cancellationReason) {
        Order order = orderRepository.findByOrderCodeForUpdate(orderCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "Không tìm thấy đơn hàng: " + orderCode));
        if (order.getStatus() == OrderStatus.CANCELLED) {
            return order;
        }

        ensureOrderCanBeCancelled(order);
        return cancelOrderInternal(order, cancellationReason);
    }

    @Override
    @Transactional
    public Order updateTrackingCode(String orderCode, String trackingCode) {
        Order order = orderRepository.findByOrderCodeForUpdate(orderCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "Không tìm thấy đơn hàng: " + orderCode));
        order.setTrackingNumber(trackingCode);
        order.setGhnOrderCode(trackingCode);
        return orderRepository.save(order);
    }

    @Override
    @Transactional(readOnly = true)
    public OrderResponse toOrderResponse(Order order) {
        if (order == null) {
            return null;
        }

        return OrderResponse.builder()
                .id(order.getId())
                .orderCode(order.getOrderCode())
                .totalPrice(order.getTotalPrice())
                .status(order.getStatus())
                .paymentMethod(order.getPaymentMethod())
                .paymentStatus(order.getPaymentStatus())
                .fullName(order.getFullName())
                .phone(order.getPhone())
                .email(order.getEmail())
                .shippingAddress(order.getShippingAddress())
                .toDistrictId(order.getToDistrictId())
                .toWardCode(order.getToWardCode())
                .shippingFee(order.getShippingFee())
                .trackingNumber(order.getTrackingNumber())
                .voucherCode(order.getVoucherCode())
                .note(order.getNote())
                .createdAt(order.getCreatedAt())
                .user(mapUser(order.getUser()))
                .orderDetails(mapOrderDetails(order.getOrderDetails()))
                .build();
    }

    private CheckoutContext buildCheckoutContext(User user, String sessionId, OrderCreateRequest request, boolean lockVoucher) {
        if (user == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "AUTH_REQUIRED", "Vui lòng đăng nhập để thanh toán");
        }
        validateShippingDestination(request);

        Cart cart = cartService.getCart(user, sessionId);
        List<CartItem> cartItems = cart.getItems() != null ? new ArrayList<>(cart.getItems()) : List.of();
        if (cartItems.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "CART_EMPTY", "Giỏ hàng đang trống");
        }

        validateRequestedItemsAgainstCart(request.getItems(), cartItems);

        String normalizedVoucherCode = voucherService.normalizeCode(request.getVoucherCode());
        Voucher appliedVoucher = voucherService.getVoucherForCheckout(normalizedVoucherCode, lockVoucher);
        if (appliedVoucher != null) {
            voucherService.validateVoucherForCheckout(appliedVoucher);
        }

        return new CheckoutContext(user, cartItems, normalizedVoucherCode, appliedVoucher);
    }

    private Order buildPendingOrder(CheckoutContext context, OrderCreateRequest request, String normalizedIdempotencyKey) {
        return Order.builder()
                .user(context.user())
                .fullName(request.getFullName())
                .phone(request.getPhone())
                .email(request.getEmail())
                .status(OrderStatus.PENDING)
                .paymentMethod(request.getPaymentMethod())
                .shippingAddress(request.getShippingAddress())
                .toDistrictId(request.getToDistrictId())
                .toWardCode(request.getToWardCode().trim())
                .shippingFee(BigDecimal.ZERO)
                .note(request.getNote())
                .voucherCode(context.normalizedVoucherCode())
                .idempotencyKey(normalizedIdempotencyKey)
                .orderCode(generateOrderCode())
                .totalPrice(BigDecimal.ZERO)
                .build();
    }

    private Order findExistingOrderByIdempotencyKey(User user, String normalizedIdempotencyKey) {
        if (normalizedIdempotencyKey == null) {
            return null;
        }
        if (user == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "AUTH_REQUIRED", "Vui lòng đăng nhập để thanh toán");
        }

        Order existingOrder = orderRepository.findByIdempotencyKey(normalizedIdempotencyKey).orElse(null);
        if (existingOrder == null) {
            return null;
        }
        assertOrderOwnership(existingOrder, user);
        return existingOrder;
    }

    private Order reserveIdempotencyKey(Order order, String normalizedIdempotencyKey) {
        if (normalizedIdempotencyKey == null) {
            return null;
        }

        try {
            orderRepository.saveAndFlush(order);
            return null;
        } catch (DataIntegrityViolationException exception) {
            entityManager.clear();
            Order existingOrder = orderRepository.findByIdempotencyKey(normalizedIdempotencyKey).orElse(null);
            if (existingOrder != null) {
                assertOrderOwnership(existingOrder, order.getUser());
                return existingOrder;
            }
            throw exception;
        }
    }

    private void assertOrderOwnership(Order order, User user) {
        if (order.getUser() != null && user != null && !order.getUser().getId().equals(user.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ORDER_FORBIDDEN", "Bạn không có quyền thao tác với đơn hàng này");
        }
    }

    private void validateShippingDestination(OrderCreateRequest request) {
        if (request.getToDistrictId() == null || request.getToDistrictId() <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "SHIPPING_DISTRICT_REQUIRED", "Vui lòng chọn quận/huyện giao hàng");
        }
        if (request.getToWardCode() == null || request.getToWardCode().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "SHIPPING_WARD_REQUIRED", "Vui lòng chọn phường/xã giao hàng");
        }
    }

    private void validateRequestedItemsAgainstCart(
            List<OrderCreateRequest.OrderItemRequest> requestedItems,
            List<CartItem> cartItems
    ) {
        if (requestedItems == null || requestedItems.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "CHECKOUT_ITEMS_REQUIRED", "Đơn hàng phải có ít nhất một sản phẩm");
        }

        Map<Long, Integer> requestQuantities = new HashMap<>();
        for (OrderCreateRequest.OrderItemRequest item : requestedItems) {
            if (item.getProductVariantId() == null || item.getQuantity() == null || item.getQuantity() <= 0) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CHECKOUT_ITEM", "Danh sách sản phẩm thanh toán không hợp lệ");
            }
            Integer previous = requestQuantities.putIfAbsent(item.getProductVariantId(), item.getQuantity());
            if (previous != null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "DUPLICATE_CHECKOUT_ITEM", "Không được gửi trùng sản phẩm trong đơn thanh toán");
            }
        }

        Map<Long, Integer> cartQuantities = new HashMap<>();
        for (CartItem cartItem : cartItems) {
            if (cartItem.getProductVariant() == null || cartItem.getProductVariant().getId() == null) {
                throw new ApiException(HttpStatus.CONFLICT, "INVALID_CART_ITEM", "Giỏ hàng đang chứa sản phẩm không hợp lệ");
            }
            int quantity = cartItem.getQuantity() != null ? cartItem.getQuantity() : 0;
            if (quantity <= 0) {
                throw new ApiException(HttpStatus.CONFLICT, "INVALID_CART_QUANTITY", "Giỏ hàng đang chứa số lượng sản phẩm không hợp lệ");
            }
            cartQuantities.put(cartItem.getProductVariant().getId(), quantity);
        }

        if (!cartQuantities.equals(requestQuantities)) {
            throw new ApiException(HttpStatus.CONFLICT, "CART_CHANGED", "Giỏ hàng đã thay đổi. Vui lòng kiểm tra lại trước khi thanh toán");
        }
    }

    private ResolvedCheckoutItems resolveCheckoutItems(List<CartItem> cartItems, boolean lockForUpdate, Order order) {
        BigDecimal subtotal = BigDecimal.ZERO;
        int totalQuantity = 0;
        List<OrderDetail> details = new ArrayList<>();

        for (CartItem cartItem : cartItems) {
            int requestedQuantity = cartItem.getQuantity() != null ? cartItem.getQuantity() : 0;
            if (requestedQuantity <= 0) {
                throw new ApiException(HttpStatus.CONFLICT, "INVALID_CART_QUANTITY", "Giỏ hàng đang chứa số lượng sản phẩm không hợp lệ");
            }

            Long variantId = cartItem.getProductVariant() != null ? cartItem.getProductVariant().getId() : null;
            ProductVariant variant = lockForUpdate
                    ? productVariantRepository.findByIdWithPessimisticLock(variantId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "VARIANT_NOT_FOUND", "Không tìm thấy biến thể sản phẩm: " + variantId))
                    : productVariantRepository.findById(variantId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "VARIANT_NOT_FOUND", "Không tìm thấy biến thể sản phẩm: " + variantId));

            if (variant.getStockQuantity() < requestedQuantity) {
                throw new ApiException(HttpStatus.CONFLICT, "INSUFFICIENT_STOCK", "Sản phẩm " + variant.getProduct().getName() + " không đủ tồn kho");
            }

            if (lockForUpdate) {
                variant.setStockQuantity(variant.getStockQuantity() - requestedQuantity);
                productVariantRepository.save(variant);
            }

            BigDecimal unitPrice = resolveUnitPrice(variant);
            subtotal = subtotal.add(unitPrice.multiply(BigDecimal.valueOf(requestedQuantity)));
            totalQuantity += requestedQuantity;

            if (order != null) {
                details.add(OrderDetail.builder()
                        .order(order)
                        .productVariant(variant)
                        .quantity(requestedQuantity)
                        .price(unitPrice)
                        .build());
            }
        }

        return new ResolvedCheckoutItems(details, subtotal, totalQuantity);
    }

    private CheckoutTotals calculateCheckoutTotals(
            OrderCreateRequest request,
            ResolvedCheckoutItems resolvedItems,
            Voucher appliedVoucher
    ) {
        BigDecimal shippingFee = calculateAuthoritativeShippingFee(request, resolvedItems.totalQuantity(), resolvedItems.subtotal());
        BigDecimal productDiscount = BigDecimal.ZERO;
        BigDecimal shippingDiscount = BigDecimal.ZERO;

        if (appliedVoucher != null) {
            voucherService.validateMinimumOrderValue(appliedVoucher, resolvedItems.subtotal());
            if (appliedVoucher.getType() == VoucherType.FREE_SHIPPING) {
                shippingDiscount = shippingFee;
            } else {
                productDiscount = voucherService.calculateDiscount(appliedVoucher, resolvedItems.subtotal()).max(BigDecimal.ZERO);
            }
        }

        BigDecimal totalDiscount = productDiscount.add(shippingDiscount);
        BigDecimal finalTotal = resolvedItems.subtotal()
                .subtract(productDiscount)
                .add(shippingFee)
                .subtract(shippingDiscount)
                .max(BigDecimal.ZERO);

        return new CheckoutTotals(shippingFee, productDiscount, shippingDiscount, totalDiscount, finalTotal);
    }

    private BigDecimal calculateAuthoritativeShippingFee(OrderCreateRequest request, int totalQuantity, BigDecimal subtotal) {
        if (totalQuantity <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "CART_EMPTY", "Giỏ hàng đang trống");
        }

        return ghnService.calculateShippingFee(
                request.getToDistrictId(),
                request.getToWardCode().trim(),
                totalQuantity * 500,
                subtotal.max(BigDecimal.ZERO).longValue()
        ).max(BigDecimal.ZERO);
    }

    private void applyTotals(Order order, ResolvedCheckoutItems resolvedItems, CheckoutTotals totals) {
        order.setShippingFee(totals.shippingFee());
        order.setTotalPrice(totals.finalTotal());
        order.getOrderDetails().clear();
        order.getOrderDetails().addAll(resolvedItems.orderDetails());

        if (totals.finalTotal().compareTo(BigDecimal.ZERO) <= 0) {
            order.setPaymentStatus(PaymentStatus.PAID);
            order.setStatus(OrderStatus.CONFIRMED);
        }
    }

    private void clearCartIfSettled(Order order, User user, String sessionId) {
        if (order.getPaymentMethod() != PaymentMethod.BANK_TRANSFER || order.getStatus() == OrderStatus.CONFIRMED) {
            cartService.clearCart(user, sessionId);
        }
    }

    private void scheduleOrderCreatedNotifications(Order order) {
        runAfterCommit(() -> {
            notifyOrdersTopic(Map.of("type", "NEW_ORDER", "orderCode", order.getOrderCode()));
            if (order.getStatus() == OrderStatus.CONFIRMED) {
                sendOrderEmail(order, OrderConfirmationEmailData.EmailType.ORDER_CONFIRMED);
            }
        });
    }

    private void scheduleStatusNotifications(Order order, OrderStatus status) {
        runAfterCommit(() -> {
            notifyOrdersTopic(Map.of(
                    "type", "ORDER_STATUS_UPDATE",
                    "orderCode", order.getOrderCode(),
                    "newStatus", status.name()
            ));

            if (status == OrderStatus.CONFIRMED) {
                sendOrderEmail(order, OrderConfirmationEmailData.EmailType.ORDER_CONFIRMED);
            } else if (status == OrderStatus.DELIVERED) {
                sendOrderEmail(order, OrderConfirmationEmailData.EmailType.ORDER_DELIVERED);
            }
        });
    }

    private void notifyOrdersTopic(Map<String, Object> payload) {
        try {
            messagingTemplate.convertAndSend("/topic/orders", payload);
        } catch (Exception exception) {
            System.err.println("WebSocket notification failed: " + exception.getMessage());
        }
    }

    private void sendOrderEmail(Order order, OrderConfirmationEmailData.EmailType emailType) {
        try {
            mailService.sendOrderStatusEmail(buildOrderEmailData(order, emailType));
        } catch (Exception exception) {
            System.err.println("Order mail failed: " + exception.getMessage());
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

    private BigDecimal resolveUnitPrice(ProductVariant variant) {
        return variant.getProduct().getPromotionalPrice() != null
                ? variant.getProduct().getPromotionalPrice()
                : (variant.getProduct().getPrice() != null ? variant.getProduct().getPrice() : BigDecimal.ZERO);
    }

    private String normalizeIdempotencyKey(String idempotencyKey) {
        if (idempotencyKey == null) {
            return null;
        }

        String normalized = idempotencyKey.trim();
        return normalized.isEmpty() ? null : normalized;
    }

    private String generateOrderCode() {
        return "ORD" + System.currentTimeMillis() + java.util.concurrent.ThreadLocalRandom.current().nextInt(100, 1000);
    }

    private Order cancelOrderInternal(Order order, String cancellationReason) {
        order.setStatus(OrderStatus.CANCELLED);
        appendCancellationReason(order, cancellationReason);
        restoreInventory(order);
        voucherService.restoreUsage(order.getVoucherCode());
        return orderRepository.save(order);
    }

    private void ensureOrderCanBeCancelled(Order order) {
        if (order.getPaymentStatus() == PaymentStatus.PAID) {
            throw new ApiException(HttpStatus.CONFLICT, "REFUND_REQUIRED", "Không thể hủy đơn hàng đã thanh toán nếu chưa có luồng hoàn tiền");
        }
        if (order.getStatus() == OrderStatus.SHIPPING
                || order.getStatus() == OrderStatus.DELIVERED
                || order.getStatus() == OrderStatus.CANCELLED) {
            throw new ApiException(HttpStatus.CONFLICT, "INVALID_ORDER_STATUS", "Không thể hủy đơn hàng ở trạng thái hiện tại");
        }
    }

    private void restoreInventory(Order order) {
        for (OrderDetail detail : order.getOrderDetails()) {
            ProductVariant variant = productVariantRepository
                    .findByIdWithPessimisticLock(detail.getProductVariant().getId())
                    .orElseThrow();
            variant.setStockQuantity(variant.getStockQuantity() + detail.getQuantity());
            productVariantRepository.save(variant);
        }
    }

    private void appendCancellationReason(Order order, String cancellationReason) {
        if (cancellationReason == null || cancellationReason.isBlank()) {
            return;
        }

        String currentNote = order.getNote();
        if (currentNote != null && currentNote.contains(cancellationReason)) {
            return;
        }

        String nextNote = (currentNote == null || currentNote.isBlank())
                ? cancellationReason
                : currentNote + " | " + cancellationReason;
        order.setNote(nextNote);
    }

    private OrderResponse.UserSummary mapUser(User user) {
        if (user == null) {
            return null;
        }

        return OrderResponse.UserSummary.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .phone(user.getPhone())
                .email(user.getEmail())
                .build();
    }

    private List<OrderResponse.OrderDetailSummary> mapOrderDetails(List<OrderDetail> orderDetails) {
        if (orderDetails == null) {
            return List.of();
        }

        return orderDetails.stream()
                .map(detail -> OrderResponse.OrderDetailSummary.builder()
                        .id(detail.getId())
                        .quantity(detail.getQuantity())
                        .price(detail.getPrice())
                        .productVariant(mapProductVariant(detail.getProductVariant()))
                        .build())
                .toList();
    }

    private OrderResponse.ProductVariantSummary mapProductVariant(ProductVariant variant) {
        if (variant == null) {
            return null;
        }

        return OrderResponse.ProductVariantSummary.builder()
                .id(variant.getId())
                .size(variant.getSize())
                .color(variant.getColor())
                .sku(variant.getSku())
                .product(mapProduct(variant.getProduct()))
                .build();
    }

    private OrderResponse.ProductSummary mapProduct(Product product) {
        if (product == null) {
            return null;
        }

        return OrderResponse.ProductSummary.builder()
                .id(product.getId())
                .name(product.getName())
                .slug(product.getSlug())
                .thumbnail(product.getThumbnail())
                .images(mapProductImages(product.getImages()))
                .build();
    }

    private List<OrderResponse.ProductImageSummary> mapProductImages(List<ProductImage> images) {
        if (images == null) {
            return List.of();
        }

        return images.stream()
                .map(image -> OrderResponse.ProductImageSummary.builder()
                        .id(image.getId())
                        .url(image.getUrl())
                        .isPrimary(image.isPrimary())
                        .build())
                .toList();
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

        List<OrderConfirmationEmailData.Item> items = order.getOrderDetails() == null
                ? List.of()
                : order.getOrderDetails().stream()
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

    private record CheckoutContext(
            User user,
            List<CartItem> cartItems,
            String normalizedVoucherCode,
            Voucher appliedVoucher
    ) {
    }

    private record ResolvedCheckoutItems(
            List<OrderDetail> orderDetails,
            BigDecimal subtotal,
            int totalQuantity
    ) {
    }

    private record CheckoutTotals(
            BigDecimal shippingFee,
            BigDecimal productDiscount,
            BigDecimal shippingDiscount,
            BigDecimal totalDiscount,
            BigDecimal finalTotal
    ) {
    }
}

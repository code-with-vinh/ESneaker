package sba.esneaker.service.impl;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.quality.Strictness;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import sba.esneaker.dto.order.OrderCreateRequest;
import sba.esneaker.dto.order.OrderQuoteResponse;
import sba.esneaker.exception.ApiException;
import sba.esneaker.model.Cart;
import sba.esneaker.model.CartItem;
import sba.esneaker.model.Order;
import sba.esneaker.model.OrderDetail;
import sba.esneaker.model.Product;
import sba.esneaker.model.ProductVariant;
import sba.esneaker.model.User;
import sba.esneaker.model.Voucher;
import sba.esneaker.model.enums.OrderStatus;
import sba.esneaker.model.enums.PaymentMethod;
import sba.esneaker.model.enums.PaymentStatus;
import sba.esneaker.model.enums.VoucherType;
import sba.esneaker.repository.OrderRepository;
import sba.esneaker.repository.ProductVariantRepository;
import sba.esneaker.repository.VoucherRepository;
import sba.esneaker.service.CartService;
import sba.esneaker.service.GhnService;
import sba.esneaker.service.MailService;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class OrderServiceImplTest {

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private ProductVariantRepository productVariantRepository;
    @Mock
    private VoucherRepository voucherRepository;
    @Mock
    private SimpMessagingTemplate messagingTemplate;
    @Mock
    private MailService mailService;
    @Mock
    private CartService cartService;
    @Mock
    private GhnService ghnService;
    @Mock
    private EntityManager entityManager;

    @InjectMocks
    private OrderServiceImpl orderService;

    private User user;
    private Product product;
    private ProductVariant variant;
    private Cart cart;
    private OrderCreateRequest request;

    @BeforeEach
    void setUp() {
        user = User.builder()
                .email("user@example.com")
                .fullName("Nguyen Van A")
                .phone("0900000000")
                .build();
        user.setId(1L);

        product = Product.builder()
                .name("Nike Air Max")
                .slug("nike-air-max")
                .price(new BigDecimal("100000"))
                .build();
        product.setId(10L);

        variant = ProductVariant.builder()
                .product(product)
                .stockQuantity(10)
                .size("42")
                .color("Black")
                .sku("SKU-100")
                .build();
        variant.setId(100L);

        CartItem cartItem = CartItem.builder()
                .productVariant(variant)
                .quantity(2)
                .build();

        cart = Cart.builder()
                .user(user)
                .items(List.of(cartItem))
                .build();

        request = buildRequest(PaymentMethod.COD, "SALE10", 100L, 2);

        when(cartService.getCart(user, null)).thenReturn(cart);
        when(productVariantRepository.findById(variant.getId())).thenReturn(Optional.of(variant));
        when(productVariantRepository.findByIdWithPessimisticLock(variant.getId())).thenReturn(Optional.of(variant));
        when(orderRepository.findByOrderCodeForUpdate(any())).thenReturn(Optional.empty());
        when(ghnService.calculateShippingFee(anyInt(), any(), anyInt(), anyLong()))
                .thenReturn(new BigDecimal("30000"));
        when(orderRepository.saveAndFlush(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    void quoteOrder_shouldReturnTotalsWhenVoucherIsValid() {
        Voucher voucher = buildVoucher(VoucherType.PERCENTAGE);
        voucher.setDiscountPercent(10);
        when(voucherRepository.findByCode("SALE10")).thenReturn(Optional.of(voucher));

        OrderQuoteResponse response = orderService.quoteOrder(user, null, request);

        assertEquals(new BigDecimal("200000"), response.getSubtotal());
        assertEquals(new BigDecimal("30000"), response.getShippingFee());
        assertEquals(new BigDecimal("20000.00"), response.getDiscount());
        assertEquals(new BigDecimal("210000.00"), response.getFinalTotal());
        assertEquals("SALE10", response.getVoucher().getCode());
    }

    @Test
    void quoteOrder_shouldRejectExpiredVoucher() {
        Voucher voucher = buildVoucher(VoucherType.PERCENTAGE);
        voucher.setEndDate(LocalDateTime.now().minusDays(1));
        when(voucherRepository.findByCode("SALE10")).thenReturn(Optional.of(voucher));

        ApiException exception = assertThrows(
                ApiException.class,
                () -> orderService.quoteOrder(user, null, request)
        );

        assertEquals("VOUCHER_EXPIRED", exception.getCode());
        assertEquals("Mã giảm giá đã hết hạn", exception.getMessage());
    }

    @Test
    void quoteOrder_shouldApplyFreeShippingVoucher() {
        Voucher voucher = buildVoucher(VoucherType.FREE_SHIPPING);
        when(voucherRepository.findByCode("SALE10")).thenReturn(Optional.of(voucher));

        OrderQuoteResponse response = orderService.quoteOrder(user, null, request);

        assertEquals(new BigDecimal("30000"), response.getShippingFee());
        assertEquals(BigDecimal.ZERO, response.getProductDiscount());
        assertEquals(new BigDecimal("30000"), response.getShippingDiscount());
        assertEquals(new BigDecimal("30000"), response.getDiscount());
        assertEquals(new BigDecimal("200000"), response.getFinalTotal());
    }

    @Test
    void quoteOrder_shouldRejectWhenCartHasChanged() {
        OrderCreateRequest changedRequest = buildRequest(PaymentMethod.COD, null, 100L, 1);

        ApiException exception = assertThrows(
                ApiException.class,
                () -> orderService.quoteOrder(user, null, changedRequest)
        );

        assertEquals("CART_CHANGED", exception.getCode());
        assertEquals("Giỏ hàng đã thay đổi. Vui lòng kiểm tra lại trước khi thanh toán", exception.getMessage());
    }

    @Test
    void quoteOrder_shouldRejectWhenStockIsInsufficient() {
        variant.setStockQuantity(1);
        request.setVoucherCode(null);

        ApiException exception = assertThrows(
                ApiException.class,
                () -> orderService.quoteOrder(user, null, request)
        );

        assertEquals("INSUFFICIENT_STOCK", exception.getCode());
        assertTrue(exception.getMessage().contains("không đủ tồn kho"));
    }

    @Test
    void createOrder_shouldCreatePendingBankTransferOrder() {
        request.setPaymentMethod(PaymentMethod.BANK_TRANSFER);
        request.setVoucherCode(null);
        when(orderRepository.findByIdempotencyKey("idem-key-1")).thenReturn(Optional.empty());

        Order order = orderService.createOrder(user, null, "idem-key-1", request);

        assertEquals(PaymentMethod.BANK_TRANSFER, order.getPaymentMethod());
        assertEquals(OrderStatus.PENDING, order.getStatus());
        assertEquals(PaymentStatus.UNPAID, order.getPaymentStatus());
        assertEquals(new BigDecimal("30000"), order.getShippingFee());
        assertEquals(new BigDecimal("230000"), order.getTotalPrice());
        assertEquals("idem-key-1", order.getIdempotencyKey());
        assertEquals(8, variant.getStockQuantity());
        assertNotNull(order.getOrderDetails());
        assertEquals(1, order.getOrderDetails().size());

        verify(cartService, never()).clearCart(user, null);
    }

    @Test
    void createOrder_shouldReturnExistingOrderWhenIdempotencyKeyAlreadyExists() {
        Order existingOrder = Order.builder()
                .orderCode("ORD-EXISTING")
                .paymentMethod(PaymentMethod.COD)
                .status(OrderStatus.PENDING)
                .totalPrice(new BigDecimal("230000"))
                .build();
        when(orderRepository.findByIdempotencyKey("idem-key-2")).thenReturn(Optional.of(existingOrder));

        Order order = orderService.createOrder(user, null, "idem-key-2", request);

        assertSame(existingOrder, order);
        verify(orderRepository, never()).saveAndFlush(any(Order.class));
        verify(productVariantRepository, never()).save(any(ProductVariant.class));
    }

    @Test
    void cancelOrderBySystem_shouldRestoreInventoryAndVoucherUsage() {
        Order order = buildExistingOrderForCancellation();
        Voucher voucher = buildVoucher(VoucherType.PERCENTAGE);
        voucher.setUsageCount(3);

        when(orderRepository.findByOrderCodeForUpdate(order.getOrderCode())).thenReturn(Optional.of(order));
        when(productVariantRepository.findByIdWithPessimisticLock(variant.getId())).thenReturn(Optional.of(variant));
        when(voucherRepository.findByCodeWithPessimisticLock("SALE10")).thenReturn(Optional.of(voucher));
        when(orderRepository.save(order)).thenReturn(order);

        Order cancelledOrder = orderService.cancelOrderBySystem(
                order.getOrderCode(),
                "Hệ thống tự động hủy do quá hạn thanh toán 5 phút."
        );

        assertEquals(OrderStatus.CANCELLED, cancelledOrder.getStatus());
        assertEquals(12, variant.getStockQuantity());
        assertEquals(2, voucher.getUsageCount());
        assertTrue(cancelledOrder.getNote().contains("Hệ thống tự động hủy do quá hạn thanh toán 5 phút."));
    }

    @Test
    void updateOrderStatus_cancelled_shouldRejectDeliveredOrder() {
        Order order = buildExistingOrderForCancellation();
        order.setStatus(OrderStatus.DELIVERED);
        when(orderRepository.findByOrderCodeForUpdate(order.getOrderCode())).thenReturn(Optional.of(order));

        ApiException exception = assertThrows(
                ApiException.class,
                () -> orderService.updateOrderStatus(order.getOrderCode(), OrderStatus.CANCELLED)
        );

        assertEquals("INVALID_ORDER_STATUS", exception.getCode());
        assertEquals("Không thể hủy đơn hàng ở trạng thái hiện tại", exception.getMessage());
    }

    @Test
    void updateOrderStatus_cancelled_shouldRejectPaidOrder() {
        Order order = buildExistingOrderForCancellation();
        order.setPaymentStatus(PaymentStatus.PAID);
        when(orderRepository.findByOrderCodeForUpdate(order.getOrderCode())).thenReturn(Optional.of(order));

        ApiException exception = assertThrows(
                ApiException.class,
                () -> orderService.updateOrderStatus(order.getOrderCode(), OrderStatus.CANCELLED)
        );

        assertEquals("REFUND_REQUIRED", exception.getCode());
        assertEquals("Không thể hủy đơn hàng đã thanh toán nếu chưa có luồng hoàn tiền", exception.getMessage());
    }

    @Test
    void createOrder_shouldIncreaseVoucherUsageForAppliedVoucher() {
        Voucher voucher = buildVoucher(VoucherType.PERCENTAGE);
        voucher.setDiscountPercent(10);
        voucher.setUsageCount(1);
        when(voucherRepository.findByCodeWithPessimisticLock("SALE10")).thenReturn(Optional.of(voucher));
        when(voucherRepository.save(voucher)).thenReturn(voucher);
        when(orderRepository.findByIdempotencyKey("idem-key-3")).thenReturn(Optional.empty());

        Order order = orderService.createOrder(user, null, "idem-key-3", request);

        assertEquals("SALE10", order.getVoucherCode());
        assertEquals(2, voucher.getUsageCount());
        verify(voucherRepository).save(voucher);
    }

    private OrderCreateRequest buildRequest(PaymentMethod paymentMethod, String voucherCode, Long variantId, int quantity) {
        OrderCreateRequest nextRequest = new OrderCreateRequest();
        nextRequest.setFullName("Nguyen Van A");
        nextRequest.setPhone("0900000000");
        nextRequest.setEmail("user@example.com");
        nextRequest.setShippingAddress("123 Nguyen Trai, Quan 1, TP.HCM");
        nextRequest.setNote("Giao gio hanh chinh");
        nextRequest.setPaymentMethod(paymentMethod);
        nextRequest.setVoucherCode(voucherCode);
        nextRequest.setToDistrictId(1442);
        nextRequest.setToWardCode("20308");

        OrderCreateRequest.OrderItemRequest itemRequest = new OrderCreateRequest.OrderItemRequest();
        itemRequest.setProductVariantId(variantId);
        itemRequest.setQuantity(quantity);
        nextRequest.setItems(List.of(itemRequest));
        return nextRequest;
    }

    private Voucher buildVoucher(VoucherType type) {
        return Voucher.builder()
                .code("SALE10")
                .type(type)
                .minOrderValue(BigDecimal.ZERO)
                .startDate(LocalDateTime.now().minusDays(1))
                .endDate(LocalDateTime.now().plusDays(1))
                .usageLimit(100)
                .usageCount(0)
                .isActive(true)
                .build();
    }

    private Order buildExistingOrderForCancellation() {
        OrderDetail detail = OrderDetail.builder()
                .productVariant(variant)
                .quantity(2)
                .price(new BigDecimal("100000"))
                .build();

        Order order = Order.builder()
                .orderCode("ORD-TEST-001")
                .status(OrderStatus.PENDING)
                .paymentStatus(PaymentStatus.UNPAID)
                .voucherCode("SALE10")
                .note("ghi chu ban dau")
                .orderDetails(List.of(detail))
                .build();
        order.setId(1L);
        return order;
    }
}

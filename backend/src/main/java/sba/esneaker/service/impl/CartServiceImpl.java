package sba.esneaker.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sba.esneaker.dto.cart.CartItemRequest;
import sba.esneaker.dto.cart.CartItemResponse;
import sba.esneaker.dto.cart.CartResponse;
import sba.esneaker.model.Cart;
import sba.esneaker.model.CartItem;
import sba.esneaker.model.OrderDetail;
import sba.esneaker.model.ProductVariant;
import sba.esneaker.model.User;
import sba.esneaker.repository.CartRepository;
import sba.esneaker.repository.ProductVariantRepository;
import sba.esneaker.service.CartService;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CartServiceImpl implements CartService {

    private final CartRepository cartRepository;
    private final ProductVariantRepository productVariantRepository;

    @Override
    @Transactional
    public Cart getCart(User user, String sessionId) {
        if (user != null) {
            return cartRepository.findByUserId(user.getId())
                    .orElseGet(() -> {
                        Cart cart = new Cart();
                        cart.setUser(user);
                        cart.setItems(new ArrayList<>()); // Đảm bảo khởi tạo list
                        return cartRepository.save(cart);
                    });
        }
        if (sessionId != null && !sessionId.isEmpty()) {
            return cartRepository.findBySessionId(sessionId)
                    .orElseGet(() -> {
                        Cart cart = new Cart();
                        cart.setSessionId(sessionId);
                        cart.setItems(new ArrayList<>()); // Đảm bảo khởi tạo list
                        return cartRepository.save(cart);
                    });
        }
        // Trường hợp không có cả 2, trả về object tạm không lưu DB
        Cart transientCart = new Cart();
        transientCart.setItems(new ArrayList<>());
        return transientCart;
    }

    @Override
    @Transactional
    public CartResponse mergeCart(User user, String sessionId) {
        // 1. Lấy giỏ hàng hiện tại của User từ DB (Dựa vào UserId trong Repository của bạn)
        Cart userCart = cartRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    // Nếu chưa từng có giỏ hàng, tạo mới gắn với User
                    Cart newCart = new Cart();
                    newCart.setUser(user);
                    newCart.setItems(new ArrayList<>());
                    return cartRepository.save(newCart);
                });

        // 2. Nếu có sessionId (giỏ hàng khách), thực hiện merge
        if (sessionId != null && !sessionId.isEmpty()) {
            Optional<Cart> guestCartOpt = cartRepository.findBySessionId(sessionId);

            if (guestCartOpt.isPresent()) {
                Cart guestCart = guestCartOpt.get();

                // Nếu giỏ hàng khách và giỏ hàng user trùng nhau thì không cần merge
                if (!guestCart.getId().equals(userCart.getId())) {

                    for (CartItem guestItem : new ArrayList<>(guestCart.getItems())) {
                        // Kiểm tra xem món hàng đó đã có trong giỏ User chưa
                        Optional<CartItem> existingUserItem = userCart.getItems().stream()
                                .filter(ui -> ui.getProductVariant().getId().equals(guestItem.getProductVariant().getId()))
                                .findFirst();

                        if (existingUserItem.isPresent()) {
                            // Cập nhật số lượng (3 cũ + 1 mới chẳng hạn)
                            existingUserItem.get().setQuantity(existingUserItem.get().getQuantity() + guestItem.getQuantity());
                        } else {
                            // Tạo Item mới hoàn toàn cho UserCart
                            CartItem newItem = CartItem.builder()
                                    .cart(userCart)
                                    .productVariant(guestItem.getProductVariant())
                                    .quantity(guestItem.getQuantity())
                                    .build();
                            userCart.addItem(newItem);
                        }
                    }

                    // 3. XÓA GIỎ HÀNG GUEST SAU KHI MERGE
                    // Quan trọng: Clear list items để tránh lỗi liên kết JPA trước khi delete
                    guestCart.getItems().clear();
                    cartRepository.save(guestCart);
                    cartRepository.delete(guestCart);
                    cartRepository.flush();
                }
            }
        }

        // 4. Lưu lại toàn bộ UserCart (lúc này đã có đủ các món từ guest)
        Cart finalCart = cartRepository.save(userCart);
        return convertToCartResponse(finalCart);
    }

    @Override
    @Transactional
    public CartResponse addToCart(User user, String sessionId, CartItemRequest request) {
        // 1. Lấy hoặc tạo mới giỏ hàng (Hàm getCart của bạn đã xử lý việc lưu xuống DB)
        Cart cart = getCart(user, sessionId);

        // Đảm bảo list items không bị null (phòng trường hợp getCart chưa khởi tạo)
        if (cart.getItems() == null) {
            cart.setItems(new ArrayList<>());
        }

        // 2. Kiểm tra Variant (Sản phẩm cụ thể: Size, Màu)
        ProductVariant variant = productVariantRepository.findById(request.getProductVariantId())
                .orElseThrow(() -> new RuntimeException("Sản phẩm không tồn tại"));

        // 3. Tìm xem sản phẩm này đã có trong giỏ chưa
        Optional<CartItem> existingItem = cart.getItems().stream()
                .filter(item -> item.getProductVariant().getId().equals(variant.getId()))
                .findFirst();

        if (existingItem.isPresent()) {
            // TÌNH HUỐNG 1: Đã có -> Cộng dồn số lượng
            CartItem item = existingItem.get();
            int newQuantity = item.getQuantity() + request.getQuantity();

            if (newQuantity <= 0) {
                // Nếu số lượng sau khi cộng <= 0 (trường hợp giảm số lượng), xóa item
                cart.getItems().remove(item);
            } else {
                item.setQuantity(newQuantity);
            }
        } else {
            // TÌNH HUỐNG 2: Chưa có -> Thêm mới
            if (request.getQuantity() > 0) {
                CartItem newItem = CartItem.builder()
                        .cart(cart)
                        .productVariant(variant)
                        .quantity(request.getQuantity())
                        .build();
                cart.getItems().add(newItem);
            }
        }
        // 4. Lưu lại (Lưu Cart sẽ tự lưu CartItem nhờ CascadeType.ALL)
        Cart savedCart = cartRepository.save(cart);
        // Ép xuống DB để đảm bảo dữ liệu mới nhất được dùng cho việc Convert DTO
        cartRepository.flush();

        return convertToCartResponse(savedCart);
    }

    @Override
    @Transactional
    public CartResponse updateCartItem(User user, String sessionId, Long itemId, int quantity) {
        // Sử dụng từ khóa final hoặc đảm bảo không gán lại biến này
        final Cart cart = getCart(user, sessionId);

        if (cart.getId() != null) {
            // Tìm item cần update
            Optional<CartItem> itemToUpdate = cart.getItems().stream()
                    .filter(item -> item.getId().equals(itemId))
                    .findFirst();

            if (itemToUpdate.isPresent()) {
                CartItem item = itemToUpdate.get();
                if (quantity <= 0) {
                    // Xóa item khỏi danh sách
                    cart.getItems().remove(item);
                } else {
                    // Cập nhật số lượng
                    item.setQuantity(quantity);
                }

                // Lưu và flush dữ liệu
                cartRepository.save(cart);
                cartRepository.flush();
            }
        }

        // Trả về kết quả từ biến cart ban đầu (đã được cập nhật dữ liệu)
        return convertToCartResponse(cart);
    }

    @Override
    @Transactional
    public CartResponse removeFromCart(User user, String sessionId, Long itemId) {
        Cart cart = getCart(user, sessionId);
        if (cart.getId() != null) {
            cart.getItems().removeIf(item -> item.getId().equals(itemId));
            cart = cartRepository.save(cart);
        }
        return convertToCartResponse(cart);
    }

    @Override
    @Transactional
    public CartResponse clearCart(User user, String sessionId) {
        Cart cart = getCart(user, sessionId);
        if (cart.getId() != null && !cart.getItems().isEmpty()) {
            cart.getItems().clear();
            cart = cartRepository.save(cart);
        }
        return convertToCartResponse(cart);
    }

    @Override
    @Transactional
    public CartResponse removeOrderedItems(User user, String sessionId, List<OrderDetail> orderDetails) {
        if ((user == null && (sessionId == null || sessionId.isEmpty())) || orderDetails == null || orderDetails.isEmpty()) {
            return getCartResponse(user, sessionId);
        }

        Cart cart = getCart(user, sessionId);
        if (cart.getId() == null || cart.getItems().isEmpty()) {
            return convertToCartResponse(cart);
        }

        for (OrderDetail detail : orderDetails) {
            if (detail.getProductVariant() == null || detail.getProductVariant().getId() == null) {
                continue;
            }

            Long variantId = detail.getProductVariant().getId();
            int quantityToRemove = detail.getQuantity() != null ? detail.getQuantity() : 0;
            if (quantityToRemove <= 0) {
                continue;
            }

            CartItem matchedItem = cart.getItems().stream()
                    .filter(item -> item.getProductVariant() != null
                            && variantId.equals(item.getProductVariant().getId()))
                    .findFirst()
                    .orElse(null);

            if (matchedItem == null) {
                continue;
            }

            int remainingQuantity = matchedItem.getQuantity() - quantityToRemove;
            if (remainingQuantity > 0) {
                matchedItem.setQuantity(remainingQuantity);
            } else {
                cart.removeItem(matchedItem);
            }
        }

        cart = cartRepository.save(cart);
        cartRepository.flush();
        return convertToCartResponse(cart);
    }

    private CartResponse convertToCartResponse(Cart cart) {
        if (cart.getId() == null) {
            return CartResponse.builder()
                    .items(new ArrayList<>())
                    .totalAmount(BigDecimal.ZERO)
                    .totalItems(0)
                    .build();
        }

        List<CartItemResponse> itemResponses = cart.getItems().stream()
                .map(item -> {
                    ProductVariant variant = item.getProductVariant();
                    BigDecimal price = resolveVariantPrice(variant);
                    BigDecimal subTotal = price.multiply(BigDecimal.valueOf(item.getQuantity()));

                    return CartItemResponse.builder()
                            .id(item.getId())
                            .variantId(variant.getId())
                            .productName(variant.getProduct().getName())
                            .variantName("Size: " + variant.getSize() + " - Color: " + variant.getColor())
                            .thumbnail(variant.getProduct().getThumbnail())
                            .price(price)
                            .quantity(item.getQuantity())
                            .subTotal(subTotal)
                            .build();
                })
                .collect(Collectors.toList());

        BigDecimal totalAmount = itemResponses.stream()
                .map(CartItemResponse::getSubTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return CartResponse.builder()
                .id(cart.getId())
                .items(itemResponses)
                .totalAmount(totalAmount)
                .totalItems(itemResponses.size())
                .build();
    }

    @Override
    @Transactional
    public CartResponse getCartResponse(User user, String sessionId) {
        return convertToCartResponse(getCart(user, sessionId));
    }

    private BigDecimal resolveVariantPrice(ProductVariant variant) {
        BigDecimal promotionalPrice = variant.getProduct().getPromotionalPrice();
        if (promotionalPrice != null) {
            return promotionalPrice;
        }

        BigDecimal regularPrice = variant.getProduct().getPrice();
        return regularPrice != null ? regularPrice : BigDecimal.ZERO;
    }
}

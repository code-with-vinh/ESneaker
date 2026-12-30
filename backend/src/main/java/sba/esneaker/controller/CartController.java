package sba.esneaker.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import sba.esneaker.dto.cart.CartItemRequest;
import sba.esneaker.dto.cart.CartResponse;
import sba.esneaker.model.User;
import sba.esneaker.repository.UserRepository;
import sba.esneaker.security.CustomUserDetails;
import sba.esneaker.service.CartService;

@RestController
@RequestMapping("/api/cart")
@RequiredArgsConstructor
public class CartController {

    private final CartService cartService;
    private final UserRepository userRepository;

    private User getAuthenticatedUser(Object principal) {
        if (principal == null) return null;
        String email;
        if (principal instanceof CustomUserDetails customUserDetails) {
            email = customUserDetails.getUsername(); // returns user's email
        } else if (principal instanceof UserDetails userDetails) {
            email = userDetails.getUsername();
        } else {
            email = principal.toString();
        }
        return userRepository.findByEmail(email).orElse(null);
    }

    @GetMapping
    public ResponseEntity<CartResponse> getCart(
            @AuthenticationPrincipal Object principal,
            @RequestHeader(value = "X-Session-ID", required = false) String sessionId
    ) {
        User user = getAuthenticatedUser(principal);
        // Khi gọi getCartResponse, nếu có user, service sẽ tự ưu tiên lấy giỏ hàng của user đó.
        return ResponseEntity.ok(cartService.getCartResponse(user, sessionId));
    }

    @PostMapping
    public ResponseEntity<CartResponse> addToCart(
            @AuthenticationPrincipal Object principal,
            @RequestHeader(value = "X-Session-ID", required = false) String sessionId,
            @RequestBody CartItemRequest request
    ) {
        User user = getAuthenticatedUser(principal);
        // Luôn truyền sessionId vào để service có dữ liệu xử lý nếu cần
        return ResponseEntity.ok(cartService.addToCart(user, sessionId, request));
    }

    @PostMapping("/merge")
    public ResponseEntity<CartResponse> mergeCart(
            @AuthenticationPrincipal Object principal,
            @RequestHeader(value = "X-Session-ID") String sessionId
    ) {
        User user = getAuthenticatedUser(principal);
        return ResponseEntity.ok(cartService.mergeCart(user, sessionId));
    }

    @PutMapping("/{itemId}")
    public ResponseEntity<CartResponse> updateCartItem(
            @AuthenticationPrincipal Object principal,
            @RequestHeader(value = "X-Session-ID", required = false) String sessionId,
            @PathVariable Long itemId,
            @RequestBody java.util.Map<String, Integer> body
    ) {
        User user = getAuthenticatedUser(principal);
        int quantity = body.getOrDefault("quantity", 1);
        return ResponseEntity.ok(cartService.updateCartItem(user, user != null ? null : sessionId, itemId, quantity));
    }

    @DeleteMapping("/{itemId}")
    public ResponseEntity<CartResponse> removeFromCart(
            @AuthenticationPrincipal Object principal,
            @RequestHeader(value = "X-Session-ID", required = false) String sessionId,
            @PathVariable Long itemId
    ) {
        User user = getAuthenticatedUser(principal);
        return ResponseEntity.ok(cartService.removeFromCart(user, user != null ? null : sessionId, itemId));
    }

    @DeleteMapping
    public ResponseEntity<CartResponse> clearCart(
            @AuthenticationPrincipal Object principal,
            @RequestHeader(value = "X-Session-ID", required = false) String sessionId
    ) {
        User user = getAuthenticatedUser(principal);
        return ResponseEntity.ok(cartService.clearCart(user, user != null ? null : sessionId));
    }
}
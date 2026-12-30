package sba.esneaker.service;

import sba.esneaker.dto.cart.CartItemRequest;
import sba.esneaker.dto.cart.CartResponse;
import sba.esneaker.model.Cart;
import sba.esneaker.model.OrderDetail;
import sba.esneaker.model.User;

import java.util.List;


public interface CartService {
    Cart getCart(User user, String sessionId);
    CartResponse getCartResponse(User user, String sessionId);
    CartResponse mergeCart(User user, String sessionId);
    CartResponse addToCart(User user, String sessionId, CartItemRequest request);
    CartResponse updateCartItem(User user, String sessionId, Long itemId, int quantity);
    CartResponse removeFromCart(User user, String sessionId, Long itemId);
    CartResponse clearCart(User user, String sessionId);
    CartResponse removeOrderedItems(User user, String sessionId, List<OrderDetail> orderDetails);
}
    

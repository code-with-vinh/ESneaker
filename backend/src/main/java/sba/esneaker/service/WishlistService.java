package sba.esneaker.service;

import sba.esneaker.dto.wishlist.WishlistResponse;

public interface WishlistService {
    boolean toggleWishlistByEmail(String email, Long productId);
    boolean checkWishlist(String email, Long productId);
    java.util.List<Long> getWishlistProductIds(String email);
    WishlistResponse getWishlistByEmail(String email, org.springframework.data.domain.Pageable pageable);
}

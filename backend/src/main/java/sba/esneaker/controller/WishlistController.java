package sba.esneaker.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import sba.esneaker.security.CustomUserDetails;
import sba.esneaker.service.WishlistService;

import java.util.List;

import static java.util.Collections.singletonMap;

@RestController
@RequestMapping("/api/wishlist")
@RequiredArgsConstructor
@PreAuthorize("hasRole('USER')") // Chặn tất cả những ai không có Role USER ngay từ cửa
public class WishlistController {

    private final WishlistService wishlistService;

    @PostMapping("/{productId}")
    public ResponseEntity<?> toggleWishlist(
            @AuthenticationPrincipal Object principal,
            @PathVariable Long productId
    ) {
        // Lấy email từ Principal
        String email = (principal instanceof CustomUserDetails ud)
                ? ud.getUsername()
                : (principal instanceof UserDetails ud2)
                ? ud2.getUsername()
                : principal.toString();

        // Gọi Service xử lý bằng Email
        boolean added = wishlistService.toggleWishlistByEmail(email, productId);

        return ResponseEntity.ok(singletonMap("added", added));
    }

    @GetMapping("/check/{productId}")
    public ResponseEntity<?> checkWishlist(
            @AuthenticationPrincipal Object principal,
            @PathVariable Long productId
    ) {
        String email = (principal instanceof CustomUserDetails ud)
                ? ud.getUsername()
                : (principal instanceof UserDetails ud2)
                ? ud2.getUsername()
                : principal.toString();

        boolean inWishlist = wishlistService.checkWishlist(email, productId);
        return ResponseEntity.ok(singletonMap("inWishlist", inWishlist));
    }

    @GetMapping
    public ResponseEntity<?> getWishlist(
            @AuthenticationPrincipal Object principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        String email = (principal instanceof CustomUserDetails ud)
                ? ud.getUsername()
                : (principal instanceof UserDetails ud2)
                ? ud2.getUsername()
                : principal.toString();

        // Tạo đối tượng Pageable (Sắp xếp theo ID giảm dần để món mới thêm hiện lên đầu)
        Pageable pageable = PageRequest.of(page, size);

        return ResponseEntity.ok(wishlistService.getWishlistByEmail(email, pageable));
    }

    @GetMapping("/ids")
    public ResponseEntity<java.util.List<Long>> getWishlistProductIds(@AuthenticationPrincipal Object principal) {
        String email = (principal instanceof CustomUserDetails ud)
                ? ud.getUsername()
                : (principal instanceof UserDetails ud2)
                ? ud2.getUsername()
                : principal.toString();

        return ResponseEntity.ok(wishlistService.getWishlistProductIds(email));
    }
}
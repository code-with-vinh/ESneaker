package sba.esneaker.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sba.esneaker.dto.product.ProductResponse;
import sba.esneaker.dto.wishlist.WishlistResponse;
import sba.esneaker.model.Product;
import sba.esneaker.model.User;
import sba.esneaker.model.Wishlist;
import sba.esneaker.repository.ProductRepository;
import sba.esneaker.repository.UserRepository;
import sba.esneaker.repository.WishlistRepository;
import sba.esneaker.service.WishlistService;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class WishlistServiceImpl implements WishlistService {
    private final WishlistRepository wishlistRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional
    public boolean toggleWishlistByEmail(String email, Long productId) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        Wishlist wishlist = wishlistRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    Wishlist newW = new Wishlist();
                    newW.setUser(user);
                    newW.setLegacyProduct(product);
                    return wishlistRepository.save(newW);
                });

        boolean added;
        boolean alreadyExists = wishlist.getProducts().stream()
                .anyMatch(p -> p.getId().equals(productId));

        if (alreadyExists) {
            wishlist.getProducts().removeIf(p -> p.getId().equals(productId));
            added = false;
        } else {
            wishlist.getProducts().add(product);
            if (wishlist.getLegacyProduct() == null) {
                wishlist.setLegacyProduct(product);
            }
            added = true;
        }
        wishlistRepository.save(wishlist);
        return added;
    }

    @Override
    @Transactional(readOnly = true)
    public boolean checkWishlist(String email, Long productId) {
        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null) return false;

        Wishlist wishlist = wishlistRepository.findByUserId(user.getId()).orElse(null);
        if (wishlist == null) return false;

        return wishlist.getProducts().stream()
                .anyMatch(p -> p.getId().equals(productId));
    }

    @Override
    @Transactional(readOnly = true)
    public java.util.List<Long> getWishlistProductIds(String email) {
        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null) return java.util.List.of();

        Wishlist wishlist = wishlistRepository.findByUserId(user.getId()).orElse(null);
        if (wishlist == null) return java.util.List.of();

        return wishlist.getProducts().stream()
                .map(Product::getId)
                .collect(java.util.stream.Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public WishlistResponse getWishlistByEmail(String email, Pageable pageable) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Wishlist wishlist = wishlistRepository.findByUserId(user.getId()).orElse(null);
        if (wishlist == null) {
            return WishlistResponse.builder()
                    .id(null)
                    .products(List.of())
                    .currentPage(pageable.getPageNumber())
                    .totalPages(0)
                    .totalElements(0)
                    .build();
        }

        // Gọi đúng tên hàm mới có @Query
        Page<Product> productPage = wishlistRepository.findAllByWishlistId(wishlist.getId(), pageable);

        List<ProductResponse> pagedResponses = productPage.getContent().stream()
                .map(this::convertToProductResponse)
                .collect(Collectors.toList());

        return WishlistResponse.builder()
                .id(wishlist.getId())
                .products(pagedResponses)
                .currentPage(productPage.getNumber())
                .totalPages(productPage.getTotalPages())
                .totalElements(productPage.getTotalElements())
                .build();
    }

    private ProductResponse convertToProductResponse(Product product) {
        // 1. Tạo bản sao "sạch" cho Brand
        sba.esneaker.model.Brand cleanBrand = null;
        if (product.getBrand() != null) {
            cleanBrand = sba.esneaker.model.Brand.builder()
                    .name(product.getBrand().getName())
                    .logoUrl(product.getBrand().getLogoUrl())
                    .build();
        }

        // 2. Tạo bản sao "sạch" cho Category
        sba.esneaker.model.Category cleanCategory = null;
        if (product.getCategory() != null) {
            cleanCategory = sba.esneaker.model.Category.builder()
                    .name(product.getCategory().getName())
                    .build();
        }

        // 3. Trả về DTO với các đối tượng đã được "lọc sạch"
        return ProductResponse.builder()
                .id(product.getId())
                .name(product.getName())
                .slug(product.getSlug())
                .description(product.getDescription())
                .price(product.getPrice())
                .promotionalPrice(product.getPromotionalPrice())
                .thumbnail(product.getThumbnail())
                .status(product.getStatus())
                .brandName(cleanBrand != null ? cleanBrand.getName() : null)
                .categoryName(cleanCategory != null ? cleanCategory.getName() : null)
                .build();
    }
}
package sba.esneaker.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import sba.esneaker.model.Product;
import sba.esneaker.model.Wishlist;

import java.util.Optional;

import org.springframework.stereotype.Repository;

@Repository
public interface WishlistRepository extends JpaRepository<Wishlist, Long> {
    @EntityGraph(attributePaths = { "products", "products.brand", "products.category" })
    Optional<Wishlist> findByUserId(Long userId);

    @Query(value = "SELECT p FROM Wishlist w JOIN w.products p LEFT JOIN FETCH p.brand LEFT JOIN FETCH p.category WHERE w.id = :wishlistId", countQuery = "SELECT count(p) FROM Wishlist w JOIN w.products p WHERE w.id = :wishlistId")
    Page<Product> findAllByWishlistId(@Param("wishlistId") Long wishlistId, Pageable pageable);
}

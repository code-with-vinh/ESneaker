package sba.esneaker.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "carts", indexes = {
        @Index(name = "idx_session_id", columnList = "session_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
public class Cart extends BaseEntity {

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", unique = true, nullable = true)
    private User user;

    @Column(name = "session_id")
    private String sessionId;

    @OneToMany(mappedBy = "cart", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Builder.Default
    private List<CartItem> items = new ArrayList<>();

    @com.fasterxml.jackson.annotation.JsonProperty("totalPrice")
    public java.math.BigDecimal getTotalPrice() {
        if (items == null)
            return java.math.BigDecimal.ZERO;
        return items.stream()
                .map(item -> {
                    ProductVariant variant = item.getProductVariant();
                    if (variant == null || variant.getProduct() == null)
                        return java.math.BigDecimal.ZERO;
                    java.math.BigDecimal price = variant.getProduct().getPromotionalPrice() != null
                            ? variant.getProduct().getPromotionalPrice()
                            : variant.getProduct().getPrice();
                    return price.multiply(java.math.BigDecimal.valueOf(item.getQuantity()));
                })
                .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add);
    }

    // Helper method to add item
    public void addItem(CartItem item) {
        this.items.add(item); // 1. Thêm item vào danh sách của Cart
        item.setCart(this);    // 2. Phải cho Item biết nó thuộc về Cart này
    }

    public void removeItem(CartItem item) {
        items.remove(item);
        item.setCart(null);
    }
}

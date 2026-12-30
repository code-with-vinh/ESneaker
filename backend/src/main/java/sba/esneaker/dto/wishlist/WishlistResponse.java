package sba.esneaker.dto.wishlist;

import lombok.Builder;
import lombok.Data;
import sba.esneaker.dto.product.ProductResponse;

import java.util.List;

@Data
@Builder
public class WishlistResponse {
    private Long id;
    private List<ProductResponse> products;
    private int currentPage;
    private int totalPages;
    private long totalElements;
}

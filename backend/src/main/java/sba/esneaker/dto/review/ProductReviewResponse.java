package sba.esneaker.dto.review;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class ProductReviewResponse {
    private ReviewStatResponse statistics;
    private List<ReviewResponse> reviews;
    private int currentPage;
    private int totalPages;
    private long totalElements;
}

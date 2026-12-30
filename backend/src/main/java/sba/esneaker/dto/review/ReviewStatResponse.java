package sba.esneaker.dto.review;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ReviewStatResponse {
    private Double averageRating;
    private Long totalReviews;
    private Long count5Star;
    private Long count4Star;
    private Long count3Star;
    private Long count2Star;
    private Long count1Star;
    private Long countWithImages;
    private Long countWithComments;
}
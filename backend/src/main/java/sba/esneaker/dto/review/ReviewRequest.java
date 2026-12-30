package sba.esneaker.dto.review;

import lombok.Data;

import java.util.List;

@Data
public class ReviewRequest {
    private Long productId;
    private Long orderId;
    private Integer rating;
    private String comment;
    private List<String> images;
}
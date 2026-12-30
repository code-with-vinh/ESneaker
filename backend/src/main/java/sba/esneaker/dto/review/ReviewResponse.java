package sba.esneaker.dto.review;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ReviewResponse {
    private Long id;
    private String fullName;
    private String avatar;
    private Integer rating;
    private String comment;
    private List<String> images;
    private String variantName; // Ví dụ: "Size: 42, Màu: Đen"
    private Long orderId;
    private String orderCode;
    private Long productId;
    private String productName;
    private String productImage;
    private LocalDateTime createdAt;
}
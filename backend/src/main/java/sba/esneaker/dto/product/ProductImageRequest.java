package sba.esneaker.dto.product;


import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class ProductImageRequest {
    private String url;
    private Long productId;

}

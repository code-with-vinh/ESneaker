package sba.esneaker.dto.product;


import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ProductImageResponse {
    private String imageUrl;

    public ProductImageResponse(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }
}

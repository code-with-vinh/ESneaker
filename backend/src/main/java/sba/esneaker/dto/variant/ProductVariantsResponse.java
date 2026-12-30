package sba.esneaker.dto.variant;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductVariantsResponse {
    private Long productId;
    private String name;
    private List<VariantResponse> variants;
}


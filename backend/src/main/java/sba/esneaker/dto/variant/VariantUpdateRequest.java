package sba.esneaker.dto.variant;

import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VariantUpdateRequest {
    private String size;
    private String color;

    @Min(value = 0, message = "Stock quantity must be at least 0")
    private Integer stockQuantity;
}


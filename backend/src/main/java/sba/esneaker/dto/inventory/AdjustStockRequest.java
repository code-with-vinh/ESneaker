package sba.esneaker.dto.inventory;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdjustStockRequest {
    @NotNull(message = "Variant ID is required")
    private Long variantId;

    @NotNull(message = "New stock is required")
    @Min(value = 0, message = "New stock must be at least 0")
    private Integer newStock;

    @NotBlank(message = "Reason is required")
    private String reason;
}


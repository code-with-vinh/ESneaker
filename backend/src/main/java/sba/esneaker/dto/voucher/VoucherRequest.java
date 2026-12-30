package sba.esneaker.dto.voucher;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;
import sba.esneaker.model.enums.VoucherType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class VoucherRequest {
    @NotBlank(message = "Voucher code cannot be blank")
    private String code;

    @NotNull(message = "Voucher type is required")
    private VoucherType type;

    @Positive(message = "Discount amount must be greater than 0")
    private BigDecimal discountAmount;

    @jakarta.validation.constraints.Min(value = 1, message = "Discount percent must be at least 1")
    @jakarta.validation.constraints.Max(value = 100, message = "Discount percent cannot exceed 100")
    private Integer discountPercent;

    @PositiveOrZero(message = "Max discount amount cannot be negative")
    private BigDecimal maxDiscountAmount;

    @NotNull(message = "Minimum order value is required")
    @PositiveOrZero(message = "Minimum order value cannot be negative")
    private BigDecimal minOrderValue;

    @NotNull(message = "Start date is required")
    private LocalDateTime startDate;

    @NotNull(message = "End date is required")
    private LocalDateTime endDate;

    @PositiveOrZero(message = "Usage limit cannot be negative")
    private Integer usageLimit;

    @com.fasterxml.jackson.annotation.JsonProperty("isActive")
    private boolean isActive = true;
}

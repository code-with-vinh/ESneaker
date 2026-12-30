package sba.esneaker.dto.voucher;

import lombok.*;
import sba.esneaker.model.enums.VoucherType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class VoucherResponse {
    private Long id;
    private String code;
    private VoucherType type;
    private BigDecimal discountAmount;
    private Integer discountPercent;
    private BigDecimal maxDiscountAmount;
    private BigDecimal minOrderValue;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private Integer usageLimit;
    private Integer usageCount;

    @com.fasterxml.jackson.annotation.JsonProperty("isActive")
    private boolean isActive;
}

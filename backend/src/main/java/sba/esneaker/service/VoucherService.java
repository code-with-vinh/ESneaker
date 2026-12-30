package sba.esneaker.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sba.esneaker.dto.voucher.VoucherRequest;
import sba.esneaker.dto.voucher.VoucherResponse;
import sba.esneaker.exception.ApiException;
import sba.esneaker.model.Voucher;
import sba.esneaker.model.enums.VoucherType;
import sba.esneaker.repository.VoucherRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class VoucherService {

    private final VoucherRepository voucherRepository;

    @Transactional(readOnly = true)
    public List<VoucherResponse> getAllPublicVouchers() {
        LocalDateTime now = LocalDateTime.now();
        return voucherRepository.findAllCurrentlyUsable(now).stream()
                .map(this::mapToPublicDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<VoucherResponse> getAllVouchersForAdmin() {
        return voucherRepository.findAll().stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public VoucherResponse validateVoucher(String code, BigDecimal orderTotal) {
        Voucher voucher = getVoucherForCheckout(normalizeCode(code), false);
        validateVoucherForPublicCheck(voucher, orderTotal);
        return mapToPublicDto(voucher);
    }

    @Transactional
    public VoucherResponse createVoucher(VoucherRequest request) {
        String normalizedCode = normalizeCode(request.getCode());
        if (voucherRepository.findByCode(normalizedCode).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "VOUCHER_CODE_EXISTS", "Mã giảm giá đã tồn tại");
        }
        validateVoucherPayload(request);
        validateDates(request.getStartDate(), request.getEndDate());

        Voucher voucher = Voucher.builder()
                .code(normalizedCode)
                .type(request.getType())
                .discountAmount(request.getDiscountAmount())
                .discountPercent(request.getDiscountPercent())
                .maxDiscountAmount(request.getMaxDiscountAmount())
                .minOrderValue(request.getMinOrderValue())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .usageLimit(request.getUsageLimit())
                .usageCount(0)
                .isActive(request.isActive())
                .build();

        return mapToDto(voucherRepository.save(voucher));
    }

    @Transactional
    public VoucherResponse updateVoucher(Long id, VoucherRequest request) {
        Voucher voucher = voucherRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "VOUCHER_NOT_FOUND", "Không tìm thấy mã giảm giá"));
        String normalizedCode = normalizeCode(request.getCode());

        if (!voucher.getCode().equals(normalizedCode)
                && voucherRepository.findByCode(normalizedCode).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "VOUCHER_CODE_EXISTS", "Mã giảm giá đã tồn tại");
        }

        validateVoucherPayload(request);
        validateDates(request.getStartDate(), request.getEndDate());

        voucher.setCode(normalizedCode);
        voucher.setType(request.getType());
        voucher.setDiscountAmount(request.getDiscountAmount());
        voucher.setDiscountPercent(request.getDiscountPercent());
        voucher.setMaxDiscountAmount(request.getMaxDiscountAmount());
        voucher.setMinOrderValue(request.getMinOrderValue());
        voucher.setStartDate(request.getStartDate());
        voucher.setEndDate(request.getEndDate());
        voucher.setUsageLimit(request.getUsageLimit());
        voucher.setActive(request.isActive());

        return mapToDto(voucherRepository.save(voucher));
    }

    @Transactional
    public void toggleVoucherStatus(Long id) {
        Voucher voucher = voucherRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "VOUCHER_NOT_FOUND", "Không tìm thấy mã giảm giá"));
        voucher.setActive(!voucher.isActive());
        voucherRepository.save(voucher);
    }

    @Transactional
    public void deleteVoucher(Long id) {
        Voucher voucher = voucherRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "VOUCHER_NOT_FOUND", "Không tìm thấy mã giảm giá"));

        voucher.setActive(false);
        LocalDateTime now = LocalDateTime.now();
        if (voucher.getEndDate() == null || voucher.getEndDate().isAfter(now)) {
            voucher.setEndDate(now);
        }
        voucherRepository.save(voucher);
    }

    @Transactional(readOnly = true)
    public Voucher getVoucherForCheckout(String normalizedCode, boolean lockForUpdate) {
        if (normalizedCode == null || normalizedCode.isBlank()) {
            return null;
        }

        return (lockForUpdate
                ? voucherRepository.findByCodeWithPessimisticLock(normalizedCode)
                : voucherRepository.findByCode(normalizedCode))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "VOUCHER_NOT_FOUND", "Không tìm thấy mã giảm giá"));
    }

    public void validateVoucherForPublicCheck(Voucher voucher, BigDecimal orderTotal) {
        if (!isVoucherCurrentlyUsable(voucher, LocalDateTime.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VOUCHER_UNAVAILABLE", "Mã giảm giá hiện không khả dụng");
        }
        validateMinimumOrderValue(voucher, orderTotal);
    }

    public void validateVoucherForCheckout(Voucher voucher) {
        if (!voucher.isActive()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VOUCHER_INACTIVE", "Mã giảm giá hiện đang bị tắt");
        }

        LocalDateTime now = LocalDateTime.now();
        if (voucher.getStartDate() != null && now.isBefore(voucher.getStartDate())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VOUCHER_NOT_STARTED", "Mã giảm giá chưa đến thời gian áp dụng");
        }
        if (voucher.getEndDate() != null && now.isAfter(voucher.getEndDate())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VOUCHER_EXPIRED", "Mã giảm giá đã hết hạn");
        }

        Integer usageLimit = voucher.getUsageLimit();
        int usageCount = voucher.getUsageCount() != null ? voucher.getUsageCount() : 0;
        if (usageLimit != null && usageLimit > 0 && usageCount >= usageLimit) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VOUCHER_LIMIT_REACHED", "Mã giảm giá đã hết lượt sử dụng");
        }
    }

    public void validateMinimumOrderValue(Voucher voucher, BigDecimal orderTotal) {
        BigDecimal safeOrderTotal = orderTotal != null ? orderTotal : BigDecimal.ZERO;
        BigDecimal minOrderValue = voucher.getMinOrderValue() != null ? voucher.getMinOrderValue() : BigDecimal.ZERO;
        if (safeOrderTotal.compareTo(minOrderValue) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VOUCHER_MIN_ORDER_NOT_MET", "Giá trị đơn hàng chưa đạt mức tối thiểu để áp dụng mã giảm giá");
        }
    }

    public BigDecimal calculateDiscount(Voucher voucher, BigDecimal subtotal) {
        if (voucher == null) {
            return BigDecimal.ZERO;
        }
        if (voucher.getType() == VoucherType.FIXED_AMOUNT) {
            return voucher.getDiscountAmount() != null ? voucher.getDiscountAmount() : BigDecimal.ZERO;
        }
        if (voucher.getType() == VoucherType.PERCENTAGE) {
            BigDecimal percent = voucher.getDiscountPercent() != null
                    ? BigDecimal.valueOf(voucher.getDiscountPercent())
                    : BigDecimal.ZERO;
            BigDecimal discount = subtotal.multiply(percent).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            if (voucher.getMaxDiscountAmount() != null && voucher.getMaxDiscountAmount().compareTo(BigDecimal.ZERO) > 0) {
                return discount.min(voucher.getMaxDiscountAmount());
            }
            return discount;
        }
        return BigDecimal.ZERO;
    }

    @Transactional
    public void incrementUsage(Voucher voucher) {
        if (voucher == null) {
            return;
        }

        int usageCount = voucher.getUsageCount() != null ? voucher.getUsageCount() : 0;
        voucher.setUsageCount(usageCount + 1);
        voucherRepository.save(voucher);
    }

    @Transactional
    public void restoreUsage(String voucherCode) {
        String normalizedCode = normalizeCode(voucherCode);
        if (normalizedCode == null) {
            return;
        }

        voucherRepository.findByCodeWithPessimisticLock(normalizedCode).ifPresent(voucher -> {
            int usageCount = voucher.getUsageCount() != null ? voucher.getUsageCount() : 0;
            if (usageCount > 0) {
                voucher.setUsageCount(usageCount - 1);
                voucherRepository.save(voucher);
            }
        });
    }

    public String normalizeCode(String code) {
        if (code == null) {
            return null;
        }
        String normalized = code.trim().toUpperCase();
        return normalized.isEmpty() ? null : normalized;
    }

    public VoucherResponse mapToDto(Voucher v) {
        return VoucherResponse.builder()
                .id(v.getId())
                .code(v.getCode())
                .type(v.getType())
                .discountAmount(v.getDiscountAmount())
                .discountPercent(v.getDiscountPercent())
                .maxDiscountAmount(v.getMaxDiscountAmount())
                .minOrderValue(v.getMinOrderValue())
                .startDate(v.getStartDate())
                .endDate(v.getEndDate())
                .usageLimit(v.getUsageLimit())
                .usageCount(v.getUsageCount())
                .isActive(v.isActive())
                .build();
    }

    public VoucherResponse mapToPublicDto(Voucher v) {
        return VoucherResponse.builder()
                .id(v.getId())
                .code(v.getCode())
                .type(v.getType())
                .discountAmount(v.getDiscountAmount())
                .discountPercent(v.getDiscountPercent())
                .maxDiscountAmount(v.getMaxDiscountAmount())
                .minOrderValue(v.getMinOrderValue())
                .startDate(v.getStartDate())
                .endDate(v.getEndDate())
                .isActive(v.isActive())
                .build();
    }

    private void validateDates(LocalDateTime startDate, LocalDateTime endDate) {
        LocalDateTime now = LocalDateTime.now().minusMinutes(1);
        if (startDate != null && startDate.isBefore(now)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_VOUCHER_DATE", "Ngày bắt đầu không được ở trong quá khứ");
        }
        if (endDate != null) {
            if (endDate.isBefore(now)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_VOUCHER_DATE", "Ngày kết thúc không được ở trong quá khứ");
            }
            if (startDate != null && endDate.isBefore(startDate)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_VOUCHER_DATE", "Ngày kết thúc phải lớn hơn ngày bắt đầu");
            }
        }
    }

    private boolean isVoucherCurrentlyUsable(Voucher voucher, LocalDateTime now) {
        if (!voucher.isActive()) {
            return false;
        }
        if (voucher.getStartDate() != null && now.isBefore(voucher.getStartDate())) {
            return false;
        }
        if (voucher.getEndDate() != null && now.isAfter(voucher.getEndDate())) {
            return false;
        }

        Integer usageLimit = voucher.getUsageLimit();
        Integer usageCount = voucher.getUsageCount();
        return usageLimit == null || usageLimit <= 0 || (usageCount != null && usageCount < usageLimit);
    }

    private void validateVoucherPayload(VoucherRequest request) {
        if (request.getType() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VOUCHER_TYPE_REQUIRED", "Vui lòng chọn loại mã giảm giá");
        }

        switch (request.getType()) {
            case FIXED_AMOUNT -> {
                if (request.getDiscountAmount() == null || request.getDiscountAmount().compareTo(BigDecimal.ZERO) <= 0) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_VOUCHER_PAYLOAD", "Mã giảm giá theo số tiền phải có giá trị giảm lớn hơn 0");
                }
                if (request.getDiscountPercent() != null) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_VOUCHER_PAYLOAD", "Mã giảm giá theo số tiền không được có phần trăm giảm");
                }
            }
            case PERCENTAGE -> {
                if (request.getDiscountPercent() == null || request.getDiscountPercent() <= 0 || request.getDiscountPercent() > 100) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_VOUCHER_PAYLOAD", "Mã giảm giá theo phần trăm phải có giá trị từ 1 đến 100");
                }
                if (request.getDiscountAmount() != null) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_VOUCHER_PAYLOAD", "Mã giảm giá theo phần trăm không được có số tiền giảm cố định");
                }
            }
            case FREE_SHIPPING -> {
                if (request.getDiscountAmount() != null || request.getDiscountPercent() != null) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_VOUCHER_PAYLOAD", "Mã miễn phí vận chuyển không được khai báo giảm giá sản phẩm");
                }
            }
        }
    }
}

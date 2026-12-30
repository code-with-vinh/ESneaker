package sba.esneaker.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import sba.esneaker.dto.voucher.VoucherRequest;
import sba.esneaker.dto.voucher.VoucherResponse;
import sba.esneaker.service.VoucherService;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/vouchers")
@RequiredArgsConstructor
public class VoucherController {

    private final VoucherService voucherService;

    @GetMapping
    public ResponseEntity<List<VoucherResponse>> getAllActiveVouchers() {
        return ResponseEntity.ok(voucherService.getAllPublicVouchers());
    }

    @GetMapping("/check")
    public ResponseEntity<VoucherResponse> checkVoucher(
            @RequestParam String code,
            @RequestParam BigDecimal totalPrice
    ) {
        try {
            return ResponseEntity.ok(voucherService.validateVoucher(code, totalPrice));
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, exception.getMessage());
        }
    }

    @GetMapping("/admin/all")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<List<VoucherResponse>> getAllVouchersForAdmin() {
        return ResponseEntity.ok(voucherService.getAllVouchersForAdmin());
    }

    @PostMapping
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<VoucherResponse> createVoucher(@RequestBody @Valid VoucherRequest request) {
        return ResponseEntity.ok(voucherService.createVoucher(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<VoucherResponse> updateVoucher(@PathVariable Long id, @RequestBody @Valid VoucherRequest request) {
        return ResponseEntity.ok(voucherService.updateVoucher(id, request));
    }

    @PatchMapping("/{id}/toggle")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<Void> toggleVoucherStatus(@PathVariable Long id) {
        voucherService.toggleVoucherStatus(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<Void> deleteVoucher(@PathVariable Long id) {
        voucherService.deleteVoucher(id);
        return ResponseEntity.noContent().build();
    }
}

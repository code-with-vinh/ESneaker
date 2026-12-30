package sba.esneaker.controller.admin;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import sba.esneaker.dto.payment.ManualPaymentMatchRequest;
import sba.esneaker.dto.payment.PaymentReconciliationIgnoreRequest;
import sba.esneaker.dto.payment.PaymentReconciliationResponse;
import sba.esneaker.dto.payment.SePaySyncResponse;
import sba.esneaker.model.enums.PaymentReconciliationReason;
import sba.esneaker.model.enums.PaymentReconciliationStatus;
import sba.esneaker.security.CustomUserDetails;
import sba.esneaker.service.PaymentReconciliationService;
import sba.esneaker.service.SePayTransactionSyncService;

@RestController
@RequestMapping("/api/admin/payment-reconciliations")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminPaymentReconciliationController {

    private final PaymentReconciliationService paymentReconciliationService;
    private final SePayTransactionSyncService sePayTransactionSyncService;

    @GetMapping
    public ResponseEntity<Page<PaymentReconciliationResponse>> getPaymentReconciliations(
            @RequestParam(required = false) PaymentReconciliationStatus status,
            @RequestParam(required = false) PaymentReconciliationReason reason,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int limit
    ) {
        Pageable pageable = PageRequest.of(page, limit, Sort.by("createdAt").descending());
        return ResponseEntity.ok(paymentReconciliationService.getRecords(status, reason, keyword, pageable));
    }

    @PostMapping("/sync")
    public ResponseEntity<SePaySyncResponse> syncFromSePayApi(
            @RequestParam(defaultValue = "180") int minutes,
            @RequestParam(defaultValue = "100") int limit
    ) {
        return ResponseEntity.ok(sePayTransactionSyncService.syncRecentIncomingTransactions(minutes, limit));
    }

    @PostMapping("/{id}/match")
    public ResponseEntity<PaymentReconciliationResponse> match(
            @PathVariable Long id,
            @Valid @RequestBody ManualPaymentMatchRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest httpServletRequest
    ) {
        return ResponseEntity.ok(paymentReconciliationService.matchRecord(
                id,
                request,
                userDetails != null ? userDetails.getUser().getId() : null,
                httpServletRequest.getRemoteAddr()
        ));
    }

    @PostMapping("/{id}/ignore")
    public ResponseEntity<PaymentReconciliationResponse> ignore(
            @PathVariable Long id,
            @RequestBody(required = false) PaymentReconciliationIgnoreRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest httpServletRequest
    ) {
        PaymentReconciliationIgnoreRequest payload = request != null ? request : new PaymentReconciliationIgnoreRequest();
        return ResponseEntity.ok(paymentReconciliationService.ignoreRecord(
                id,
                payload,
                userDetails != null ? userDetails.getUser().getId() : null,
                httpServletRequest.getRemoteAddr()
        ));
    }
}

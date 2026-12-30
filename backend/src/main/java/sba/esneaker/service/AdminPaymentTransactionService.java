package sba.esneaker.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sba.esneaker.dto.payment.AdminPaymentTransactionResponse;
import sba.esneaker.model.PaymentTransaction;
import sba.esneaker.model.enums.PaymentMethod;
import sba.esneaker.model.enums.PaymentStatus;
import sba.esneaker.repository.PaymentTransactionRepository;

@Service
@RequiredArgsConstructor
public class AdminPaymentTransactionService {

    private final PaymentTransactionRepository paymentTransactionRepository;

    @Transactional(readOnly = true)
    public Page<AdminPaymentTransactionResponse> getTransactions(
            PaymentMethod paymentMethod,
            PaymentStatus status,
            String keyword,
            Pageable pageable
    ) {
        String normalizedKeyword = normalizeKeyword(keyword);
        return paymentTransactionRepository.searchForAdmin(paymentMethod, status, normalizedKeyword, pageable)
                .map(this::toResponse);
    }

    private AdminPaymentTransactionResponse toResponse(PaymentTransaction transaction) {
        return AdminPaymentTransactionResponse.builder()
                .id(transaction.getId())
                .transactionRef(transaction.getTransactionRef())
                .orderCode(transaction.getOrder() != null ? transaction.getOrder().getOrderCode() : null)
                .paymentMethod(transaction.getPaymentMethod())
                .amount(transaction.getAmount())
                .status(transaction.getStatus())
                .paymentTime(transaction.getPaymentTime())
                .gatewayResponseCode(transaction.getGatewayResponseCode())
                .createdAt(transaction.getCreatedAt())
                .build();
    }

    private String normalizeKeyword(String keyword) {
        if (keyword == null) {
            return null;
        }
        String trimmed = keyword.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}

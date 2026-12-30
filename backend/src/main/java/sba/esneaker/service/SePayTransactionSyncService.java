package sba.esneaker.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import sba.esneaker.dto.payment.SePaySyncResponse;
import sba.esneaker.dto.payment.PaymentWebhookResult;
import sba.esneaker.dto.sepay.SePayTransaction;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class SePayTransactionSyncService {

    private final SePayUserApiService sePayUserApiService;
    private final PaymentProcessingService paymentProcessingService;
    private final SePayService sePayService;
    private final ObjectMapper objectMapper;

    @Value("${app.bank.account-number:}")
    private String accountNumber;

    @Value("${sepay.sync.lookback-minutes:180}")
    private int defaultLookbackMinutes;

    @Value("${sepay.sync.limit:100}")
    private int defaultLimit;

    public SePaySyncResponse syncRecentIncomingTransactions() {
        return syncRecentIncomingTransactions(defaultLookbackMinutes, defaultLimit);
    }

    public SePaySyncResponse syncRecentIncomingTransactions(int lookbackMinutes, int limit) {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime from = now.minusMinutes(Math.max(1, lookbackMinutes));

        List<SePayTransaction> transactions = sePayUserApiService.listTransactions(
                accountNumber,
                from,
                now,
                Math.max(1, limit)
        );

        int processedCount = 0;
        int queuedCount = 0;
        int skippedCount = 0;
        int failedCount = 0;

        for (SePayTransaction transaction : transactions) {
            if (!isIncomingTransaction(transaction)) {
                skippedCount++;
                continue;
            }

            try {
                SePayService.SePayWebhookData data = toWebhookData(transaction);
                Map<String, Object> rawPayload = objectMapper.convertValue(transaction, Map.class);
                rawPayload.put("transferType", "in");
                rawPayload.put("transferAmount", data.getAmount());
                if (data.getContent() != null) {
                    rawPayload.put("content", data.getContent());
                }
                if (data.getReferenceCode() != null) {
                    rawPayload.put("referenceCode", data.getReferenceCode());
                }

                PaymentWebhookResult result = paymentProcessingService.processSePayTransaction(data, rawPayload);
                String message = result.getBody() != null ? result.getBody().getMessage() : null;

                if (result.getStatus() == HttpStatus.OK && "Payment processed successfully".equals(message)) {
                    processedCount++;
                } else if (result.getStatus() == HttpStatus.OK && "Queued for manual reconciliation".equals(message)) {
                    queuedCount++;
                } else {
                    skippedCount++;
                }
            } catch (Exception exception) {
                failedCount++;
                log.error("Failed to sync SePay transaction {}: {}", transaction.getId(), exception.getMessage(), exception);
            }
        }

        return SePaySyncResponse.builder()
                .fetchedCount(transactions.size())
                .processedCount(processedCount)
                .queuedCount(queuedCount)
                .skippedCount(skippedCount)
                .failedCount(failedCount)
                .syncedAt(LocalDateTime.now())
                .build();
    }

    private boolean isIncomingTransaction(SePayTransaction transaction) {
        BigDecimal amountIn = parseDecimal(transaction.getAmountIn());
        return amountIn.compareTo(BigDecimal.ZERO) > 0;
    }

    private SePayService.SePayWebhookData toWebhookData(SePayTransaction transaction) {
        SePayService.SePayWebhookData data = new SePayService.SePayWebhookData();
        String content = transaction.getContent() != null && !transaction.getContent().isBlank()
                ? transaction.getContent()
                : transaction.getTransactionContent();

        String paymentCode = transaction.getCode();
        if (paymentCode == null || paymentCode.isBlank()) {
            paymentCode = sePayService.extractOrderCode(content);
        }

        data.setOrderCode(paymentCode != null ? paymentCode.trim().toUpperCase() : null);
        data.setAmount(parseDecimal(transaction.getAmountIn()));
        data.setTransactionId(transaction.getId());
        data.setTransferType("in");
        data.setGateway(transaction.getBankBrandName());
        data.setAccountNumber(transaction.getAccountNumber());
        data.setTransactionDate(transaction.getTransactionDate());
        data.setReferenceCode(transaction.getReferenceNumber());
        data.setContent(content);
        data.setDescription(content);
        return data;
    }

    private BigDecimal parseDecimal(String value) {
        if (value == null || value.isBlank()) {
            return BigDecimal.ZERO;
        }
        return new BigDecimal(value.trim());
    }
}

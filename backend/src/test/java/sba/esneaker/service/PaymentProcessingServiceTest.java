package sba.esneaker.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import sba.esneaker.dto.payment.PaymentWebhookResult;
import sba.esneaker.model.enums.PaymentReconciliationReason;

import java.math.BigDecimal;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PaymentProcessingServiceTest {

    @Mock
    private SePayService sePayService;
    @Mock
    private PaymentOrderLookupService paymentOrderLookupService;
    @Mock
    private PaymentEntityLookupService paymentEntityLookupService;
    @Mock
    private PaymentReconciliationService paymentReconciliationService;
    @Mock
    private BankTransferSettlementService bankTransferSettlementService;

    @InjectMocks
    private PaymentProcessingService paymentProcessingService;

    @Test
    void handleSePayWebhook_shouldIgnoreDuplicateTransaction() {
        SePayService.SePayWebhookData data = new SePayService.SePayWebhookData();
        data.setOrderCode("ORD-123");
        data.setTransactionId("TXN-001");
        data.setAmount(new BigDecimal("230000"));

        when(sePayService.parseWebhook(any())).thenReturn(data);
        when(paymentEntityLookupService.existsPaymentTransactionByRef("TXN-001")).thenReturn(true);

        PaymentWebhookResult result = paymentProcessingService.handleSePayWebhook(
                null,
                null,
                null,
                Map.of("id", "TXN-001")
        );

        assertEquals(HttpStatus.OK, result.getStatus());
        assertEquals("Already processed", result.getBody().getMessage());
        assertEquals("TXN-001", result.getBody().getTransactionId());
        assertTrue(Boolean.TRUE.equals(result.getBody().getSuccess()));
    }

    @Test
    void handleSePayWebhook_shouldQueueWhenMissingPaymentCode() {
        SePayService.SePayWebhookData data = new SePayService.SePayWebhookData();
        data.setTransactionId("TXN-002");
        data.setAmount(new BigDecimal("150000"));

        when(sePayService.parseWebhook(any())).thenReturn(data);

        PaymentWebhookResult result = paymentProcessingService.handleSePayWebhook(
                null,
                null,
                null,
                Map.of("id", "TXN-002")
        );

        assertEquals(HttpStatus.OK, result.getStatus());
        assertEquals("Queued for manual reconciliation", result.getBody().getMessage());
        assertTrue(Boolean.TRUE.equals(result.getBody().getSuccess()));

        verify(paymentReconciliationService).recordForManualReview(
                any(),
                any(),
                org.mockito.ArgumentMatchers.eq(PaymentReconciliationReason.MISSING_CODE),
                any()
        );
    }
}

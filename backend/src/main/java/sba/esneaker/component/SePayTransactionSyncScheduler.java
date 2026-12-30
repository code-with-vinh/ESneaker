package sba.esneaker.component;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import sba.esneaker.dto.payment.SePaySyncResponse;
import sba.esneaker.service.SePayTransactionSyncService;

@Component
@RequiredArgsConstructor
@Slf4j
public class SePayTransactionSyncScheduler {

    private final SePayTransactionSyncService sePayTransactionSyncService;

    @Value("${sepay.sync.enabled:true}")
    private boolean syncEnabled;

    @Scheduled(fixedDelayString = "${sepay.sync.fixed-delay-ms:600000}")
    public void syncRecentTransactions() {
        if (!syncEnabled) {
            return;
        }

        try {
            SePaySyncResponse response = sePayTransactionSyncService.syncRecentIncomingTransactions();
            if (response.getFetchedCount() > 0 || response.getQueuedCount() > 0 || response.getProcessedCount() > 0) {
                log.info(
                        "SePay sync finished. fetched={}, processed={}, queued={}, skipped={}, failed={}",
                        response.getFetchedCount(),
                        response.getProcessedCount(),
                        response.getQueuedCount(),
                        response.getSkippedCount(),
                        response.getFailedCount()
                );
            }
        } catch (Exception exception) {
            log.error("SePay periodic sync failed: {}", exception.getMessage(), exception);
        }
    }
}

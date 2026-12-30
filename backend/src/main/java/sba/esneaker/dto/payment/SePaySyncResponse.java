package sba.esneaker.dto.payment;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SePaySyncResponse {
    private int fetchedCount;
    private int processedCount;
    private int queuedCount;
    private int skippedCount;
    private int failedCount;
    private LocalDateTime syncedAt;
}

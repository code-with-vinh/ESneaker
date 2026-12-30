package sba.esneaker.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import sba.esneaker.dto.audit.AuditLogResponse;
import sba.esneaker.model.AuditLog;

public interface AuditLogService {
    void logActionAsync(String action, String entityName, String entityId, String oldValue, String newValue, Long userId, String ipAddress);

    Page<AuditLogResponse> getAllAuditLogs(Pageable pageable);

    Page<AuditLogResponse> getAuditLogsByUserId(Long userId, Pageable pageable);

    Page<AuditLogResponse> getAuditLogsByAction(String action, Pageable pageable);
}

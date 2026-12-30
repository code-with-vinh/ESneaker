package sba.esneaker.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import sba.esneaker.dto.audit.AuditLogResponse;
import sba.esneaker.model.AuditLog;
import sba.esneaker.model.User;
import sba.esneaker.repository.AuditLogRepository;
import sba.esneaker.repository.UserRepository;
import sba.esneaker.service.AuditLogService;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuditLogServiceImpl implements AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    @Override
    @Async
    public void logActionAsync(String action, String entityName, String entityId, String oldValue, String newValue, Long userId, String ipAddress) {
        try {
            AuditLog auditLog = AuditLog.builder()
                    .action(action)
                    .entityName(entityName)
                    .entityId(entityId)
                    .oldValue(oldValue)
                    .newValue(newValue)
                    .userId(userId)
                    .ipAddress(ipAddress)
                    .build();
            auditLogRepository.save(auditLog);
        } catch (Exception e) {
            log.error("Failed to save audit log for action: {} on entity: {} with id: {}", action, entityName, entityId, e);
        }
    }

    @Override
    public Page<AuditLogResponse> getAllAuditLogs(Pageable pageable) {
        Page<AuditLog> auditLogs = auditLogRepository.findAllByOrderByCreatedAtDesc(pageable);
        return auditLogs.map(this::mapToAuditLogResponse);
    }

    @Override
    public Page<AuditLogResponse> getAuditLogsByUserId(Long userId, Pageable pageable) {
        Page<AuditLog> auditLogs = auditLogRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        return auditLogs.map(this::mapToAuditLogResponse);
    }

    @Override
    public Page<AuditLogResponse> getAuditLogsByAction(String action, Pageable pageable) {
        Page<AuditLog> auditLogs = auditLogRepository.findByActionOrderByCreatedAtDesc(action, pageable);
        return auditLogs.map(this::mapToAuditLogResponse);
    }

    private AuditLogResponse mapToAuditLogResponse(AuditLog auditLog) {
        String userEmail = null;
        if (auditLog.getUserId() != null) {
            userEmail = userRepository.findById(auditLog.getUserId())
                    .map(User::getEmail)
                    .orElse("Unknown");
        }

        return AuditLogResponse.builder()
                .id(auditLog.getId())
                .userId(auditLog.getUserId())
                .userEmail(userEmail)
                .action(auditLog.getAction())
                .entityName(auditLog.getEntityName())
                .entityId(auditLog.getEntityId())
                .oldValue(auditLog.getOldValue())
                .newValue(auditLog.getNewValue())
                .ipAddress(auditLog.getIpAddress())
                .createdAt(auditLog.getCreatedAt())
                .build();
    }
}



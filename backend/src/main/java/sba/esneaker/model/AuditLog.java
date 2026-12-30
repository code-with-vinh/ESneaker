package sba.esneaker.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "audit_logs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditLog extends BaseEntity {

    @Column(name = "user_id")
    private Long userId; // Nullable if system action

    @Column(nullable = false)
    private String action; // CREATE, UPDATE, DELETE, LOGIN

    @Column(name = "entity_name", nullable = false)
    private String entityName; // Product, Order, User

    @Column(name = "entity_id", nullable = false)
    private String entityId;

    @Column(name = "old_value", columnDefinition = "TEXT")
    private String oldValue; // JSON string

    @Column(name = "new_value", columnDefinition = "TEXT")
    private String newValue; // JSON string
    
    @Column(name = "ip_address")
    private String ipAddress;
}

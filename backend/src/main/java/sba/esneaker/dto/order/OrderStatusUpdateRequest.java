package sba.esneaker.dto.order;

import jakarta.validation.constraints.NotNull;
import lombok.Data;
import sba.esneaker.model.enums.OrderStatus;

@Data
public class OrderStatusUpdateRequest {
    @NotNull(message = "Order status is required")
    private OrderStatus status;
}

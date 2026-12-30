package sba.esneaker.dto.sepay;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class SePayIpnRequest {
    @JsonProperty("notification_type")
    private String notificationType;

    @JsonProperty("order")
    private OrderData order;

    @JsonProperty("transaction")
    private TransactionData transaction;

    @Data
    public static class OrderData {
        @JsonProperty("id")
        private String id;

        @JsonProperty("order_id")
        private String orderId;

        @JsonProperty("order_amount")
        private BigDecimal orderAmount;

        @JsonProperty("order_invoice_number")
        private String orderInvoiceNumber;

        @JsonProperty("order_description")
        private String orderDescription;
    }

    @Data
    public static class TransactionData {
        @JsonProperty("id")
        private String id;

        @JsonProperty("transaction_id")
        private String transactionId;

        @JsonProperty("transaction_amount")
        private BigDecimal transactionAmount;

        @JsonProperty("transaction_date")
        private String transactionDate;

        @JsonProperty("transaction_status")
        private String transactionStatus;
    }
}

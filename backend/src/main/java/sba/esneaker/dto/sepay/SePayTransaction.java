package sba.esneaker.dto.sepay;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class SePayTransaction {
    @JsonProperty("id")
    private String id;

    @JsonProperty("transaction_date")
    private String transactionDate;

    @JsonProperty("account_number")
    private String accountNumber;

    @JsonProperty("sub_account")
    private String subAccount;

    @JsonProperty("amount_in")
    private String amountIn;

    @JsonProperty("amount_out")
    private String amountOut;

    @JsonProperty("accumulated")
    private String accumulated;

    @JsonProperty("code")
    private String code;

    @JsonProperty("transaction_content")
    private String transactionContent;

    // Các trường dành riêng cho Webhook (SePay gửi content thay vì
    // transaction_content)
    @JsonProperty("content")
    private String content;

    @JsonProperty("transferAmount")
    private BigDecimal transferAmount;

    @JsonProperty("reference_number")
    private String referenceNumber;

    @JsonProperty("bank_brand_name")
    private String bankBrandName;

    @JsonProperty("bank_account_id")
    private String bankAccountId;
}

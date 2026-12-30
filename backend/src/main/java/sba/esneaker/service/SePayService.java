package sba.esneaker.service;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import sba.esneaker.model.Order;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class SePayService {

    @Value("${sepay.merchant.id}")
    private String merchant;

    @Value("${sepay.secret.key}")
    private String secretKey;

    @Value("${sepay.webhook.url}")
    private String webhookUrl;

    public String generateCheckoutUrl(Order order) {
        // Step 1: Chuẩn bị tham số theo đúng thứ tự tài liệu yêu cầu (Dùng LinkedHashMap)
        // Thứ tự: merchant, operation, payment_method, order_amount, currency, order_invoice_number, 
        // order_description, customer_id, success_url, error_url, cancel_url
        java.util.Map<String, String> params = new java.util.LinkedHashMap<>();
        params.put("merchant", merchant);
        params.put("operation", "PURCHASE");
        params.put("payment_method", "BANK_TRANSFER");
        params.put("order_amount", order.getTotalPrice().stripTrailingZeros().toPlainString());
        params.put("currency", "VND");
        params.put("order_invoice_number", order.getOrderCode());
        params.put("order_description", "Thanh toan don hang " + order.getOrderCode());
        params.put("customer_id", order.getUser() != null ? order.getUser().getId().toString() : "GUEST");
        params.put("success_url", "http://localhost:5173/my-orders/" + order.getOrderCode() + "?status=success");
        params.put("error_url", "http://localhost:5173/my-orders/" + order.getOrderCode() + "?status=error");
        params.put("cancel_url", "http://localhost:5173/my-orders/" + order.getOrderCode() + "?status=cancel");

        // Step 2: Tạo chuỗi ký (field1=value1,field2=value2,...) theo đúng thứ tự params
        String signedString = params.entrySet().stream()
                .map(e -> e.getKey() + "=" + e.getValue())
                .collect(java.util.stream.Collectors.joining(","));

        // Step 3: Hash với HMAC-SHA256 và Base64 encode
        String signature = hmacSha256(signedString, secretKey);

        // Build the final redirect URL (Sử dụng Endpoint Sandbox v1)
        try {
            StringBuilder url = new StringBuilder("https://pgapi-sandbox.sepay.vn/v1/checkout/init?");
            for (java.util.Map.Entry<String, String> entry : params.entrySet()) {
                url.append(entry.getKey())
                   .append("=")
                   .append(java.net.URLEncoder.encode(entry.getValue(), "UTF-8"))
                   .append("&");
            }
            url.append("signature=").append(java.net.URLEncoder.encode(signature, "UTF-8"));
            return url.toString();
        } catch (java.io.UnsupportedEncodingException e) {
            throw new RuntimeException("Failed to encode URL parameters", e);
        }
    }

    public SePayWebhookData parseWebhook(java.util.Map<String, Object> body) {
        SePayWebhookData data = new SePayWebhookData();
        
        // Trường hợp 1: Cổng thanh toán SePay (IPN) - JSON lồng nhau
        if (body.containsKey("notification_type") && body.containsKey("order")) {
            java.util.Map<String, Object> orderMap = (java.util.Map<String, Object>) body.get("order");
            java.util.Map<String, Object> txMap = (java.util.Map<String, Object>) body.get("transaction");
            
            data.setOrderCode((String) orderMap.get("order_invoice_number"));
            Object amountObj = txMap.get("transaction_amount");
            data.setAmount(amountObj instanceof Number ? new java.math.BigDecimal(amountObj.toString()) : java.math.BigDecimal.ZERO);
            data.setTransactionId((String) txMap.get("id"));
            data.setContent(getString(body, "order_description"));
        } 
        // Trường hợp 2: Biến động số dư (Direct Hook) - JSON phẳng
        else {
            data.setGateway(getString(body, "gateway"));
            data.setAccountNumber(getString(body, "accountNumber", "account_number"));
            data.setTransactionDate(getString(body, "transactionDate", "transaction_date"));
            data.setReferenceCode(getString(body, "referenceCode", "reference_code"));
            data.setDescription(getString(body, "description"));

            Object transferType = body.get("transferType");
            if (transferType == null) {
                transferType = body.get("transfer_type");
            }
            data.setTransferType(transferType != null ? String.valueOf(transferType).trim().toLowerCase() : null);

            String extractedCode = extractWebhookCode(body.get("code"));
            if (extractedCode != null) {
                data.setOrderCode(extractedCode);
            }

            String rawContent = body.containsKey("content") ? String.valueOf(body.get("content")) : String.valueOf(body.get("transaction_content"));
            data.setContent(rawContent != null && !"null".equals(rawContent) ? rawContent : null);
            if (data.getOrderCode() == null && rawContent != null && !"null".equals(rawContent)) {
                data.setOrderCode(extractOrderCode(rawContent));
            }
            
            Object amountObj = body.get("transferAmount");
            if (amountObj == null) amountObj = body.get("amount_in");
            if (amountObj == null) amountObj = body.get("transfer_amount");
            
            data.setAmount(amountObj != null ? new java.math.BigDecimal(amountObj.toString()) : java.math.BigDecimal.ZERO);
            data.setTransactionId(body.get("id") != null ? String.valueOf(body.get("id")) : null);
        }
        return data;
    }

    private String extractWebhookCode(Object codeValue) {
        if (codeValue == null) {
            return null;
        }

        String code = String.valueOf(codeValue).trim();
        if (code.isEmpty() || "null".equalsIgnoreCase(code)) {
            return null;
        }

        return code.toUpperCase();
    }

    @lombok.Data
    public static class SePayWebhookData {
        private String orderCode;
        private java.math.BigDecimal amount;
        private String transactionId;
        private String transferType;
        private String gateway;
        private String accountNumber;
        private String transactionDate;
        private String referenceCode;
        private String content;
        private String description;

        public boolean isIncomingTransfer() {
            return transferType == null || transferType.isBlank() || "in".equalsIgnoreCase(transferType);
        }
    }

    private String getString(Map<String, Object> body, String... keys) {
        for (String key : keys) {
            Object value = body.get(key);
            if (value != null) {
                String text = String.valueOf(value).trim();
                if (!text.isEmpty() && !"null".equalsIgnoreCase(text)) {
                    return text;
                }
            }
        }
        return null;
    }

    public String extractOrderCode(String content) {
        if (content == null) return null;
        String upperContent = content.toUpperCase();
        // Regex bắt mọi chuỗi bắt đầu bằng ORD và theo sau là số/gạch ngang
        java.util.regex.Pattern pattern = java.util.regex.Pattern.compile("ORD[\\d\\-]+");
        java.util.regex.Matcher matcher = pattern.matcher(upperContent);

        if (matcher.find()) {
            return matcher.group();
        }
        return null;
    }

    private String hmacSha256(String data, String key) {
        try {
            Mac sha256_HMAC = Mac.getInstance("HmacSHA256");
            SecretKeySpec secret_key = new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            sha256_HMAC.init(secret_key);
            byte[] hash = sha256_HMAC.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(hash);
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate signature", e);
        }
    }
}

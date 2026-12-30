package sba.esneaker.service.impl;

import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import sba.esneaker.dto.mail.OrderConfirmationEmailData;
import sba.esneaker.service.MailService;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@Slf4j
public class MailServiceImpl implements MailService {

    private static final Locale VIETNAMESE = Locale.forLanguageTag("vi-VN");
    private static final DateTimeFormatter DATE_TIME_FORMATTER = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private final JavaMailSender mailSender;

    @Async
    @Override
    public void sendOrderStatusEmail(OrderConfirmationEmailData emailData) {
        if (emailData == null || emailData.getRecipientEmail() == null || emailData.getRecipientEmail().isBlank()) {
            log.error("Cannot send order email: No recipient email found");
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setTo(emailData.getRecipientEmail());
            helper.setSubject(buildSubject(emailData));
            helper.setText(buildOrderEmailContent(emailData), true);

            mailSender.send(message);
            log.info("Order email sent: type={}, orderCode={}, to={}",
                    emailData.getEmailType(), emailData.getOrderCode(), emailData.getRecipientEmail());
        } catch (Exception e) {
            log.error("Failed to send order email to {}. Error: {}",
                    emailData.getRecipientEmail(), e.getMessage(), e);
        }
    }

    private String buildSubject(OrderConfirmationEmailData emailData) {
        String orderCode = defaultText(emailData.getOrderCode(), "N/A");
        OrderConfirmationEmailData.EmailType emailType = emailData.getEmailType();
        if (emailType == OrderConfirmationEmailData.EmailType.ORDER_DELIVERED) {
            return "Đơn hàng #" + orderCode + " đã được giao thành công - ESneaker";
        }
        if (emailType == OrderConfirmationEmailData.EmailType.PAYMENT_SUCCESS) {
            return "Thanh toán thành công cho đơn #" + orderCode + " - ESneaker";
        }
        return "Đơn hàng #" + orderCode + " đã được xác nhận - ESneaker";
    }

    private String buildOrderEmailContent(OrderConfirmationEmailData emailData) {
        String title = buildTitle(emailData.getEmailType());
        String intro = buildIntro(emailData);
        String accentColor = buildAccentColor(emailData.getEmailType());

        return "<html><body style='margin:0;padding:24px;background:#f4f7fb;font-family:Arial,sans-serif;color:#1f2937;'>"
                + "<div style='max-width:720px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:18px;overflow:hidden;'>"
                + "<div style='padding:28px 32px;background:" + accentColor + ";color:#ffffff;'>"
                + "<div style='font-size:13px;letter-spacing:1px;text-transform:uppercase;opacity:.9;'>ESneaker</div>"
                + "<h1 style='margin:10px 0 6px;font-size:28px;line-height:1.2;'>" + escapeHtml(title) + "</h1>"
                + "<p style='margin:0;font-size:15px;line-height:1.6;opacity:.96;'>" + escapeHtml(intro) + "</p>"
                + "</div>"
                + "<div style='padding:28px 32px;'>"
                + "<p style='margin:0 0 16px;font-size:15px;'>Xin chào <strong>" + escapeHtml(defaultText(emailData.getRecipientName(), "Khách hàng")) + "</strong>,</p>"
                + "<p style='margin:0 0 24px;font-size:15px;color:#4b5563;line-height:1.7;'>"
                + "Dưới đây là thông tin đơn hàng và hóa đơn chi tiết của bạn."
                + "</p>"
                + buildOverview(emailData)
                + buildItemsTable(emailData.getItems())
                + buildSummary(emailData)
                + buildDeliveryInfo(emailData)
                + "<p style='margin:28px 0 0;font-size:12px;color:#9ca3af;text-align:center;'>"
                + "Đây là email tự động, vui lòng không phản hồi.<br/>© 2026 ESneaker Store. All rights reserved."
                + "</p>"
                + "</div></div></body></html>";
    }

    private String buildOverview(OrderConfirmationEmailData emailData) {
        StringBuilder html = new StringBuilder();
        html.append("<div style='display:block;background:#f8fafc;border:1px solid #e5e7eb;border-radius:14px;padding:18px 20px;margin-bottom:24px;'>");
        html.append(row("Mã đơn hàng", "<span style='font-family:monospace;font-weight:700;'>" + escapeHtml(defaultText(emailData.getOrderCode(), "N/A")) + "</span>"));
        html.append(row("Ngày đặt", formatDateTime(emailData.getCreatedAt())));
        html.append(row("Trạng thái đơn hàng", formatOrderStatus(emailData.getOrderStatus())));
        html.append(row("Trạng thái thanh toán", formatPaymentStatus(emailData.getPaymentStatus())));
        html.append(row("Phương thức thanh toán", formatPaymentMethod(emailData.getPaymentMethod())));
        if (hasText(emailData.getTrackingNumber())) {
            html.append(row("Mã vận đơn", "<span style='font-family:monospace;font-weight:700;'>" + escapeHtml(emailData.getTrackingNumber()) + "</span>"));
        }
        html.append("</div>");
        return html.toString();
    }

    private String buildItemsTable(List<OrderConfirmationEmailData.Item> items) {
        StringBuilder rows = new StringBuilder();
        for (OrderConfirmationEmailData.Item item : items == null ? List.<OrderConfirmationEmailData.Item>of() : items) {
            BigDecimal unitPrice = item.getPrice() != null ? item.getPrice() : BigDecimal.ZERO;
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(item.getQuantity() != null ? item.getQuantity() : 0));
            rows.append("<tr>")
                    .append("<td style='padding:14px 12px;border-bottom:1px solid #eef2f7;'>")
                    .append("<div style='display:flex;align-items:center;gap:12px;'>")
                    .append("<img src='").append(escapeHtml(defaultText(item.getImageUrl(), "https://placehold.co/100")))
                    .append("' alt='product' style='width:56px;height:56px;object-fit:cover;border-radius:10px;border:1px solid #e5e7eb;'/>")
                    .append("<div>")
                    .append("<div style='font-weight:700;color:#111827;'>").append(escapeHtml(defaultText(item.getProductName(), "Sản phẩm"))).append("</div>")
                    .append("<div style='font-size:12px;color:#6b7280;margin-top:4px;'>")
                    .append("Size: ").append(escapeHtml(defaultText(item.getSize(), "-")))
                    .append(" | Màu: ").append(escapeHtml(defaultText(item.getColor(), "-")))
                    .append("</div></div></div></td>")
                    .append("<td style='padding:14px 12px;text-align:center;border-bottom:1px solid #eef2f7;'>")
                    .append(item.getQuantity() != null ? item.getQuantity() : 0)
                    .append("</td>")
                    .append("<td style='padding:14px 12px;text-align:right;border-bottom:1px solid #eef2f7;'>")
                    .append(formatCurrency(unitPrice))
                    .append("</td>")
                    .append("<td style='padding:14px 12px;text-align:right;border-bottom:1px solid #eef2f7;font-weight:700;'>")
                    .append(formatCurrency(lineTotal))
                    .append("</td>")
                    .append("</tr>");
        }

        return "<table style='width:100%;border-collapse:collapse;margin:0 0 24px;'>"
                + "<thead><tr style='background:#f8fafc;color:#374151;'>"
                + "<th style='padding:12px;text-align:left;border-bottom:1px solid #e5e7eb;'>Sản phẩm</th>"
                + "<th style='padding:12px;text-align:center;border-bottom:1px solid #e5e7eb;'>SL</th>"
                + "<th style='padding:12px;text-align:right;border-bottom:1px solid #e5e7eb;'>Đơn giá</th>"
                + "<th style='padding:12px;text-align:right;border-bottom:1px solid #e5e7eb;'>Thành tiền</th>"
                + "</tr></thead><tbody>"
                + rows
                + "</tbody></table>";
    }

    private String buildSummary(OrderConfirmationEmailData emailData) {
        StringBuilder html = new StringBuilder();
        html.append("<div style='background:#111827;color:#f9fafb;border-radius:16px;padding:20px 22px;margin-bottom:24px;'>");
        html.append(summaryRow("Tạm tính", formatCurrency(emailData.getSubtotal())));
        html.append(summaryRow("Phí vận chuyển", formatCurrency(emailData.getShippingFee())));
        if (hasText(emailData.getVoucherCode())) {
            html.append(summaryRow("Voucher", escapeHtml(emailData.getVoucherCode())));
        }
        if (positive(emailData.getDiscountAmount())) {
            html.append(summaryRow("Giảm giá", "-" + formatCurrency(emailData.getDiscountAmount())));
        }
        html.append("<div style='margin-top:14px;padding-top:14px;border-top:1px solid rgba(255,255,255,.16);display:flex;justify-content:space-between;gap:16px;font-size:18px;font-weight:700;'>")
                .append("<span>Tổng thanh toán</span>")
                .append("<span>").append(formatCurrency(emailData.getTotalPrice())).append("</span>")
                .append("</div>");
        html.append("</div>");
        return html.toString();
    }

    private String buildDeliveryInfo(OrderConfirmationEmailData emailData) {
        StringBuilder html = new StringBuilder();
        html.append("<div style='border:1px solid #e5e7eb;border-radius:14px;padding:18px 20px;'>");
        html.append("<h3 style='margin:0 0 14px;font-size:16px;color:#111827;'>Thông tin giao hàng</h3>");
        html.append(row("Người nhận", escapeHtml(defaultText(emailData.getRecipientName(), "Khách hàng"))));
        html.append(row("Số điện thoại", escapeHtml(defaultText(emailData.getPhone(), "-"))));
        html.append(row("Địa chỉ", escapeHtml(defaultText(emailData.getShippingAddress(), "-"))));
        if (hasText(emailData.getNote())) {
            html.append(row("Ghi chú", escapeHtml(emailData.getNote())));
        }
        html.append("</div>");
        return html.toString();
    }

    private String buildTitle(OrderConfirmationEmailData.EmailType emailType) {
        if (emailType == OrderConfirmationEmailData.EmailType.ORDER_DELIVERED) {
            return "Đơn hàng đã giao thành công";
        }
        if (emailType == OrderConfirmationEmailData.EmailType.PAYMENT_SUCCESS) {
            return "Thanh toán thành công";
        }
        return "Đơn hàng đã được xác nhận";
    }

    private String buildIntro(OrderConfirmationEmailData emailData) {
        if (emailData.getEmailType() == OrderConfirmationEmailData.EmailType.ORDER_DELIVERED) {
            return "Đơn hàng " + defaultText(emailData.getOrderCode(), "") + " đã được giao đến bạn thành công.";
        }
        if (emailData.getEmailType() == OrderConfirmationEmailData.EmailType.PAYMENT_SUCCESS) {
            return "Chúng tôi đã ghi nhận thanh toán online thành công cho đơn hàng " + defaultText(emailData.getOrderCode(), "") + ".";
        }
        return "Đơn hàng " + defaultText(emailData.getOrderCode(), "") + " đã được xác nhận và đang được chuẩn bị.";
    }

    private String buildAccentColor(OrderConfirmationEmailData.EmailType emailType) {
        if (emailType == OrderConfirmationEmailData.EmailType.ORDER_DELIVERED) {
            return "linear-gradient(135deg,#059669,#10b981)";
        }
        if (emailType == OrderConfirmationEmailData.EmailType.PAYMENT_SUCCESS) {
            return "linear-gradient(135deg,#2563eb,#4f46e5)";
        }
        return "linear-gradient(135deg,#4f46e5,#7c3aed)";
    }

    private String row(String label, String value) {
        return "<div style='display:flex;justify-content:space-between;gap:16px;margin-bottom:10px;'>"
                + "<span style='color:#6b7280;'>" + escapeHtml(label) + "</span>"
                + "<span style='font-weight:600;text-align:right;color:#111827;'>" + value + "</span>"
                + "</div>";
    }

    private String summaryRow(String label, String value) {
        return "<div style='display:flex;justify-content:space-between;gap:16px;margin-bottom:10px;font-size:14px;'>"
                + "<span style='color:#d1d5db;'>" + escapeHtml(label) + "</span>"
                + "<span style='font-weight:600;text-align:right;'>" + value + "</span>"
                + "</div>";
    }

    private String formatCurrency(BigDecimal amount) {
        NumberFormat currencyFormat = NumberFormat.getCurrencyInstance(VIETNAMESE);
        return currencyFormat.format(amount != null ? amount : BigDecimal.ZERO);
    }

    private String formatDateTime(java.time.LocalDateTime value) {
        return value != null ? value.format(DATE_TIME_FORMATTER) : "-";
    }

    private String formatPaymentMethod(String paymentMethod) {
        if ("BANK_TRANSFER".equals(paymentMethod)) {
            return "Chuyển khoản";
        }
        if ("COD".equals(paymentMethod)) {
            return "Thanh toán khi nhận hàng";
        }
        return defaultText(paymentMethod, "-");
    }

    private String formatPaymentStatus(String paymentStatus) {
        if ("PAID".equals(paymentStatus)) {
            return "Đã thanh toán";
        }
        if ("UNPAID".equals(paymentStatus)) {
            return "Chưa thanh toán";
        }
        if ("FAILED".equals(paymentStatus)) {
            return "Thanh toán thất bại";
        }
        return defaultText(paymentStatus, "-");
    }

    private String formatOrderStatus(String orderStatus) {
        if ("CONFIRMED".equals(orderStatus)) {
            return "Đã xác nhận";
        }
        if ("DELIVERED".equals(orderStatus)) {
            return "Đã giao";
        }
        if ("SHIPPING".equals(orderStatus)) {
            return "Đang giao";
        }
        if ("PENDING".equals(orderStatus)) {
            return "Chờ xử lý";
        }
        if ("CANCELLED".equals(orderStatus)) {
            return "Đã hủy";
        }
        return defaultText(orderStatus, "-");
    }

    private boolean positive(BigDecimal amount) {
        return amount != null && amount.compareTo(BigDecimal.ZERO) > 0;
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private String defaultText(String value, String fallback) {
        return hasText(value) ? value : fallback;
    }

    private String escapeHtml(String input) {
        if (input == null) {
            return "";
        }
        return input
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}

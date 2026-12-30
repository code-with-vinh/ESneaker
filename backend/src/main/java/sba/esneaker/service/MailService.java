package sba.esneaker.service;

import sba.esneaker.dto.mail.OrderConfirmationEmailData;

public interface MailService {
    void sendOrderStatusEmail(OrderConfirmationEmailData emailData);
}

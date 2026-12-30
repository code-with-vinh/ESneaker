package sba.esneaker.service;

import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.hibernate.Session;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sba.esneaker.model.Order;
import sba.esneaker.model.PaymentTransaction;
import sba.esneaker.repository.OrderRepository;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class PaymentEntityLookupService {

    private final EntityManager entityManager;
    private final OrderRepository orderRepository;

    @Transactional(readOnly = true)
    public Optional<Order> findOrderByOrderCode(String orderCode) {
        if (orderCode == null || orderCode.isBlank()) {
            return Optional.empty();
        }

        return session().bySimpleNaturalId(Order.class).loadOptional(orderCode.trim());
    }

    @Transactional
    public Optional<Order> findOrderByOrderCodeForUpdate(String orderCode) {
        if (orderCode == null || orderCode.isBlank()) {
            return Optional.empty();
        }

        return orderRepository.findByOrderCodeForUpdate(orderCode.trim());
    }

    @Transactional(readOnly = true)
    public boolean existsPaymentTransactionByRef(String transactionRef) {
        if (transactionRef == null || transactionRef.isBlank()) {
            return false;
        }

        return session().bySimpleNaturalId(PaymentTransaction.class)
                .loadOptional(transactionRef.trim())
                .isPresent();
    }

    private Session session() {
        return entityManager.unwrap(Session.class);
    }
}

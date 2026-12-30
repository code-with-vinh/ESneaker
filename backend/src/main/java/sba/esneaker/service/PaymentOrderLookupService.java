package sba.esneaker.service;

import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sba.esneaker.repository.OrderRepository;

@Service
@RequiredArgsConstructor
public class PaymentOrderLookupService {

    private final OrderRepository orderRepository;

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = "paymentOrderCodeLookup", key = "#normalizedOrderCode", unless = "#result == null")
    public String findCanonicalOrderCode(String normalizedOrderCode) {
        if (normalizedOrderCode == null || normalizedOrderCode.isBlank()) {
            return null;
        }
        return orderRepository.findCanonicalOrderCodeByNormalizedOrderCode(normalizedOrderCode).orElse(null);
    }
}

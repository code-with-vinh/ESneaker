package sba.esneaker.service;

import org.springframework.stereotype.Service;
import sba.esneaker.dto.product.ProductImageResponse;

import java.util.List;

@Service
public interface ProductImageService {

    List<ProductImageResponse> getProductImageById(Long id);

    void createProductImage(String url, Long id);
}

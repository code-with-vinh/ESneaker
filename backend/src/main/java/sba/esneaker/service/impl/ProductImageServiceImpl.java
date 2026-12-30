package sba.esneaker.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import sba.esneaker.dto.product.ProductImageResponse;
import sba.esneaker.model.Product;
import sba.esneaker.model.ProductImage;
import sba.esneaker.repository.ProductImageRepository;
import sba.esneaker.repository.ProductRepository;
import sba.esneaker.service.ProductImageService;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ProductImageServiceImpl implements ProductImageService {

    private final ProductImageRepository productImageRepository;
    private final ProductRepository productRepository;

    @Override
    public List<ProductImageResponse> getProductImageById(Long id){

        List<ProductImage> lstImage = productImageRepository.findByProductId(id);


        return lstImage.stream()
                .map(img -> new ProductImageResponse(img.getUrl()))
                .toList();
    }

    public void createProductImage(String url, Long id){
        Optional<Product> p = productRepository.findById(id);
        productImageRepository.save(new ProductImage(url,true, p.orElseThrow()));
    }

}

package sba.esneaker.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import sba.esneaker.model.Brand;
import sba.esneaker.repository.BrandRepository;
import sba.esneaker.service.BrandService;

import java.util.List;

@Service
@RequiredArgsConstructor
public class BrandServiceImpl implements BrandService {

    private final BrandRepository brandRepository;

    @Override
    public List<Brand> getAllBrands() {
        return brandRepository.findAll();
    }

    @Override
    public Brand createBrand(Brand brand) {
        if (brandRepository.findBySlug(brand.getSlug()).isPresent()) {
            throw new RuntimeException("Slug already exists");
        }
        return brandRepository.save(brand);
    }

    @Override
    public Brand updateBrand(Long id, Brand brand) {
        Brand existingBrand = brandRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Brand not found"));
        existingBrand.setName(brand.getName());
        existingBrand.setDescription(brand.getDescription());
        existingBrand.setLogoUrl(brand.getLogoUrl());
        return brandRepository.save(existingBrand);
    }

    @Override
    public void deleteBrand(Long id) {
        brandRepository.deleteById(id);
    }
}

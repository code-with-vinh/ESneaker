package sba.esneaker.service;

import sba.esneaker.model.Brand;
import java.util.List;

public interface BrandService {
    List<Brand> getAllBrands();
    Brand createBrand(Brand brand);
    Brand updateBrand(Long id, Brand brand);
    void deleteBrand(Long id);
}

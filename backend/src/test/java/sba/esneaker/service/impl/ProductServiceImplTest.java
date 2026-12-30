package sba.esneaker.service.impl;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import sba.esneaker.dto.product.ProductUpdateRequest;
import sba.esneaker.model.Brand;
import sba.esneaker.model.Category;
import sba.esneaker.model.Product;
import sba.esneaker.repository.BrandRepository;
import sba.esneaker.repository.CategoryRepository;
import sba.esneaker.repository.ProductRepository;
import sba.esneaker.service.AuditLogService;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class ProductServiceImplTest {

    @Mock
    private ProductRepository productRepository;
    @Mock
    private CategoryRepository categoryRepository;
    @Mock
    private BrandRepository brandRepository;
    @Mock
    private AuditLogService auditLogService;

    @InjectMocks
    private ProductServiceImpl productService;

    private Product existingProduct;
    private ProductUpdateRequest updateRequest;

    @BeforeEach
    void setUp() {
        Category category = new Category();
        category.setId(1L);

        Brand brand = new Brand();
        brand.setId(1L);

        existingProduct = new Product();
        existingProduct.setId(100L);
        existingProduct.setName("Old Sneaker");
        existingProduct.setPrice(new BigDecimal("100.00"));
        existingProduct.setPromotionalPrice(null);
        existingProduct.setCategory(category);
        existingProduct.setBrand(brand);

        updateRequest = new ProductUpdateRequest();
        updateRequest.setName("New Sneaker");
        updateRequest.setDescription("New Desc");
        updateRequest.setPrice(new BigDecimal("120.00"));
        updateRequest.setPromotionalPrice(new BigDecimal("110.00"));
        updateRequest.setCategoryId(1L);
        updateRequest.setBrandId(1L);
    }

    @Test
    void updateProduct_shouldLogPriceAndInfoChanges() {
        when(productRepository.findById(100L)).thenReturn(Optional.of(existingProduct));
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(new Category()));
        when(brandRepository.findById(1L)).thenReturn(Optional.of(new Brand()));
        when(productRepository.save(any(Product.class))).thenReturn(existingProduct); // Mock save to return the mutated entity

        productService.updateProduct(100L, updateRequest);

        // Verify Price Change was logged
        verify(auditLogService).logActionAsync(
                eq("UPDATE_PRICE"), eq("Product"), eq("100"), eq("100.00"), eq("120.00"), any(), anyString()
        );

        // Verify Promo Price Change was logged
        verify(auditLogService).logActionAsync(
                eq("UPDATE_PROMO_PRICE"), eq("Product"), eq("100"), eq("null"), eq("110.00"), any(), anyString()
        );
        
        // Verify Info Change was logged
        verify(auditLogService).logActionAsync(
                eq("UPDATE_PRODUCT_INFO"), eq("Product"), eq("100"), eq("Name: Old Sneaker"), eq("Name: New Sneaker"), any(), anyString()
        );

        verify(productRepository, times(1)).save(any(Product.class));
        assertEquals("New Sneaker", existingProduct.getName());
        assertEquals(new BigDecimal("120.00"), existingProduct.getPrice());
    }

    @Test
    void updateProduct_noPriceChange_shouldNotLogPrice() {
        updateRequest.setPrice(new BigDecimal("100.00")); // Same price
        updateRequest.setPromotionalPrice(null); // Same promo price
        updateRequest.setName("Old Sneaker"); // Same name

        when(productRepository.findById(100L)).thenReturn(Optional.of(existingProduct));
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(new Category()));
        when(brandRepository.findById(1L)).thenReturn(Optional.of(new Brand()));
        when(productRepository.save(any(Product.class))).thenReturn(existingProduct);

        productService.updateProduct(100L, updateRequest);

        // Verify no price logs
        verify(auditLogService, never()).logActionAsync(
                eq("UPDATE_PRICE"), anyString(), anyString(), anyString(), anyString(), any(), anyString()
        );
        verify(auditLogService, never()).logActionAsync(
                eq("UPDATE_PROMO_PRICE"), anyString(), anyString(), anyString(), anyString(), any(), anyString()
        );
        
        // Verify no info logs
        verify(auditLogService, never()).logActionAsync(
                eq("UPDATE_PRODUCT_INFO"), anyString(), anyString(), anyString(), anyString(), any(), anyString()
        );
    }
}

package sba.esneaker.component;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import sba.esneaker.model.Brand;
import sba.esneaker.model.Category;
import sba.esneaker.model.Product;
import sba.esneaker.model.ProductVariant;
import sba.esneaker.model.enums.ProductStatus;
import sba.esneaker.repository.BrandRepository;
import sba.esneaker.repository.CategoryRepository;
import sba.esneaker.repository.ProductRepository;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Component
@RequiredArgsConstructor
public class DatabaseSeeder implements CommandLineRunner {

        private final CategoryRepository categoryRepository;
        private final BrandRepository brandRepository;
        private final ProductRepository productRepository;
        private final sba.esneaker.repository.VoucherRepository voucherRepository;

        @Override
        public void run(String... args) {
                if (categoryRepository.count() == 0) {
                        seedCategories();
                }
                if (brandRepository.count() == 0) {
                        seedBrands();
                }
                if (productRepository.count() == 0 || true) { // Force update product prices for testing
                        seedProducts();
                }
                if (voucherRepository.count() == 0 || true) {
                        seedVouchers();
                }
        }

        private void seedVouchers() {
                saveOrUpdateVoucher("HELLO2026", sba.esneaker.model.enums.VoucherType.FIXED_AMOUNT,
                                new BigDecimal("500"),
                                new BigDecimal("1000"), null);
                saveOrUpdateVoucher("SALE10", sba.esneaker.model.enums.VoucherType.PERCENTAGE, null,
                                new BigDecimal("0"),
                                10);
        }

        private void saveOrUpdateVoucher(String code, sba.esneaker.model.enums.VoucherType type, BigDecimal amount,
                        BigDecimal minVal, Integer percent) {
                sba.esneaker.model.Voucher v = voucherRepository.findByCode(code).orElse(null);
                if (v == null) {
                        v = sba.esneaker.model.Voucher.builder()
                                        .code(code)
                                        .type(type)
                                        .discountAmount(amount)
                                        .discountPercent(percent)
                                        .minOrderValue(minVal)
                                        .startDate(java.time.LocalDateTime.now())
                                        .endDate(java.time.LocalDateTime.now().plusMonths(1))
                                        .isActive(true)
                                        .usageLimit(100)
                                        .build();
                } else {
                        v.setType(type);
                        v.setDiscountAmount(amount);
                        v.setDiscountPercent(percent);
                        v.setMinOrderValue(minVal);
                        v.setActive(true);
                }
                voucherRepository.save(v);
        }

        private void seedCategories() {
                Category running = Category.builder()
                                .name("Running")
                                .slug("running")
                                .description("Giày chạy bộ chuyên nghiệp")
                                .build();
                Category lifestyle = Category.builder()
                                .name("Lifestyle")
                                .slug("lifestyle")
                                .description("Giày thời trang hằng ngày")
                                .build();
                categoryRepository.saveAll(List.of(running, lifestyle));
        }

        private void seedBrands() {
                Brand nike = Brand.builder()
                                .name("Nike")
                                .slug("nike")
                                .description("Just Do It")
                                .build();
                Brand adidas = Brand.builder()
                                .name("Adidas")
                                .slug("adidas")
                                .description("Impossible is nothing")
                                .build();
                brandRepository.saveAll(List.of(nike, adidas));
        }

        private void seedProducts() {
                Category running = categoryRepository.findBySlug("running").orElse(null);
                Brand nike = brandRepository.findBySlug("nike").orElse(null);

                if (running != null && nike != null) {
                        saveOrUpdateProduct(
                                        "Nike Air Max 2026",
                                        "nike-air-max-2026",
                                        "Mẫu giày chạy bộ hot nhất năm 2026",
                                        new BigDecimal("1000"),
                                        running,
                                        nike,
                                        List.of(
                                                        ProductVariant.builder().size("42").color("White")
                                                                        .sku("NIKE-AM26-W42").stockQuantity(100)
                                                                        .build(),
                                                        ProductVariant.builder().size("43").color("White")
                                                                        .sku("NIKE-AM26-W43").stockQuantity(50)
                                                                        .build()),
                                        List.of(
                                                        "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80",
                                                        "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=500&q=80"));

                        saveOrUpdateProduct(
                                        "Nike Pegasus Trail",
                                        "nike-pegasus-trail",
                                        "Giày leo núi bền bỉ",
                                        new BigDecimal("1000"),
                                        running,
                                        nike,
                                        List.of(
                                                        ProductVariant.builder().size("41").color("Black")
                                                                        .sku("NIKE-PT-B41").stockQuantity(30).build()),
                                        List.of(
                                                        "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=500&q=80"));
                }
        }

        private void saveOrUpdateProduct(String name, String slug, String desc, BigDecimal price, Category cat,
                        Brand brand, List<ProductVariant> variants, List<String> imageUrls) {
                Product product = productRepository.findBySlug(slug).orElse(null);
                if (product == null) {
                        product = Product.builder()
                                        .name(name)
                                        .slug(slug)
                                        .description(desc)
                                        .price(price)
                                        .category(cat)
                                        .brand(brand)
                                        .status(ProductStatus.ACTIVE)
                                        .variants(new ArrayList<>())
                                        .build();

                        for (ProductVariant v : variants) {
                                v.setProduct(product);
                                product.getVariants().add(v);
                        }

                        List<sba.esneaker.model.ProductImage> images = new ArrayList<>();
                        for (int i = 0; i < imageUrls.size(); i++) {
                                images.add(sba.esneaker.model.ProductImage.builder()
                                                .url(imageUrls.get(i))
                                                .isPrimary(i == 0)
                                                .product(product)
                                                .build());
                        }
                        product.setImages(images);
                } else {
                        product.setPrice(price);
                        product.setPromotionalPrice(null); // Clear promotional price to ensure 1000 is used
                }
                productRepository.save(product);
        }
}

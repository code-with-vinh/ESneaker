package sba.esneaker.config;

import org.ehcache.config.builders.CacheConfigurationBuilder;
import org.ehcache.config.builders.ExpiryPolicyBuilder;
import org.ehcache.config.builders.ResourcePoolsBuilder;
import org.ehcache.jsr107.Eh107Configuration;
import org.hibernate.cache.jcache.ConfigSettings;
import org.springframework.boot.autoconfigure.orm.jpa.HibernatePropertiesCustomizer;
import org.springframework.cache.CacheManager;
import org.springframework.cache.jcache.JCacheCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.cache.Caching;
import javax.cache.spi.CachingProvider;
import java.time.Duration;

@Configuration
public class PaymentCacheConfig {

    @Bean(destroyMethod = "close")
    public javax.cache.CacheManager jCacheManager() {
        CachingProvider cachingProvider = Caching.getCachingProvider("org.ehcache.jsr107.EhcacheCachingProvider");
        javax.cache.CacheManager cacheManager = cachingProvider.getCacheManager();

        registerCache(cacheManager, "paymentOrderCodeLookup");
        registerCache(cacheManager, "payment-order");
        registerCache(cacheManager, "payment-order-natural-id");
        registerCache(cacheManager, "payment-transaction");
        registerCache(cacheManager, "payment-transaction-natural-id");

        return cacheManager;
    }

    @Bean
    public CacheManager cacheManager(javax.cache.CacheManager jCacheManager) {
        return new JCacheCacheManager(jCacheManager);
    }

    @Bean
    public HibernatePropertiesCustomizer hibernateCacheCustomizer(javax.cache.CacheManager jCacheManager) {
        return hibernateProperties -> hibernateProperties.put(ConfigSettings.CACHE_MANAGER, jCacheManager);
    }

    private void registerCache(javax.cache.CacheManager cacheManager, String cacheName) {
        if (cacheManager.getCache(cacheName) != null) {
            return;
        }

        var configuration = CacheConfigurationBuilder
                .newCacheConfigurationBuilder(Object.class, Object.class, ResourcePoolsBuilder.heap(1000))
                .withExpiry(ExpiryPolicyBuilder.timeToLiveExpiration(Duration.ofMinutes(30)))
                .build();

        cacheManager.createCache(cacheName, Eh107Configuration.fromEhcacheCacheConfiguration(configuration));
    }
}

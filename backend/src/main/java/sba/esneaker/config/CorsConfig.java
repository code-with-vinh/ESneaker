package sba.esneaker.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

/**
 * CORS Configuration để cho phép Vite + React frontend kết nối với backend.
 *
 * Mặc định cho phép:
 *   - http://localhost:5173 (Vite dev server)
 *   - http://localhost:3000 (CRA / fallback)
 *
 * Để thêm domain production, cập nhật property:
 *   app.cors.allowed-origins=https://your-domain.com,https://www.your-domain.com
 */
@Configuration
public class CorsConfig {

    @Value("${app.cors.allowed-origins:http://localhost:5173,http://localhost:5174}")
    private List<String> allowedOrigins;

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();

        // Cho phép các origins từ config (Vite = 5173, CRA = 3000)
        config.setAllowedOrigins(allowedOrigins);

        // Cho phép tất cả HTTP methods
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));

        // Cho phép tất cả headers (bao gồm Authorization, X-Session-ID, Content-Type, ...)
        config.setAllowedHeaders(List.of(
                "Authorization",
                "Content-Type",
                "Idempotency-Key",
                "idempotency-key",
                "X-Session-ID",
                "Accept",
                "Origin",
                "X-Requested-With"
        ));

        // Expose Authorization header để frontend có thể đọc được
        config.setExposedHeaders(List.of("Authorization"));

        // Cho phép gửi credentials (cookies, Authorization header)
        config.setAllowCredentials(true);

        // Cache preflight request trong 1 giờ
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        // Áp dụng CORS config cho tất cả endpoints
        source.registerCorsConfiguration("/**", config);

        return source;
    }
}

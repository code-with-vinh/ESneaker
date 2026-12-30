package sba.esneaker.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestTemplate;

@Configuration
@ConfigurationProperties(prefix = "ghn.api")
@Getter
@Setter
public class GhnConfig {

    private String token;
    private String shopId;
    private String baseUrl = "https://dev-online-gateway.ghn.vn/shiip/public-api";

    private int fromDistrictId ;
    private String fromWardCode ;

    @Bean
    public RestTemplate ghnRestTemplate() {
        return new RestTemplate();
    }
}

package sba.esneaker;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableAsync
@EnableScheduling
@EnableCaching
@EnableJpaAuditing(auditorAwareRef = "auditorAware")
public class ESneakerApplication {

    public static void main(String[] args) {
        SpringApplication.run(ESneakerApplication.class, args);
    }

}

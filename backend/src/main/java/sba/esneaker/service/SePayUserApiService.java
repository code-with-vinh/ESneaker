package sba.esneaker.service;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;
import sba.esneaker.dto.sepay.SePayListResponse;
import sba.esneaker.dto.sepay.SePayTransaction;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SePayUserApiService {

    private static final DateTimeFormatter API_DATE_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final RestTemplateBuilder restTemplateBuilder;

    @Value("${sepay.userapi.token:}")
    private String sePayUserApiToken;

    @Value("${sepay.userapi.base-url:https://my.sepay.vn/userapi}")
    private String sePayUserApiBaseUrl;

    public List<SePayTransaction> listTransactions(
            String accountNumber,
            LocalDateTime transactionDateMin,
            LocalDateTime transactionDateMax,
            int limit
    ) {
        if (sePayUserApiToken == null || sePayUserApiToken.trim().isEmpty()) {
            throw new IllegalStateException("SePay user API token is not configured");
        }

        RestTemplate restTemplate = restTemplateBuilder
                .setConnectTimeout(Duration.ofSeconds(5))
                .setReadTimeout(Duration.ofSeconds(10))
                .build();

        UriComponentsBuilder uriBuilder = UriComponentsBuilder
                .fromHttpUrl(sePayUserApiBaseUrl + "/transactions/list")
                .queryParam("limit", limit);

        if (accountNumber != null && !accountNumber.isBlank()) {
            uriBuilder.queryParam("account_number", accountNumber.trim());
        }
        if (transactionDateMin != null) {
            uriBuilder.queryParam("transaction_date_min", API_DATE_FORMAT.format(transactionDateMin));
        }
        if (transactionDateMax != null) {
            uriBuilder.queryParam("transaction_date_max", API_DATE_FORMAT.format(transactionDateMax));
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(sePayUserApiToken.trim());
        headers.setContentType(MediaType.APPLICATION_JSON);

        ResponseEntity<SePayListResponse> response = restTemplate.exchange(
                uriBuilder.encode().build().toUri(),
                HttpMethod.GET,
                new HttpEntity<>(headers),
                SePayListResponse.class
        );

        SePayListResponse body = response.getBody();
        return body != null && body.getTransactions() != null ? body.getTransactions() : List.of();
    }
}

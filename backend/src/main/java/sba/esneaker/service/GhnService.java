package sba.esneaker.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import sba.esneaker.config.GhnConfig;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class GhnService {

    private final GhnConfig ghnConfig;
    private final RestTemplate ghnRestTemplate;
    private final ObjectMapper objectMapper;

    // ─── Address Master Data ─────────────────────────────────

    public JsonNode getProvinces() {
        String url = ghnConfig.getBaseUrl() + "/master-data/province";
        return callGhn(url, HttpMethod.GET, new HashMap<>());
    }

    public JsonNode getDistricts(int provinceId) {
        String url = ghnConfig.getBaseUrl() + "/master-data/district";
        Map<String, Object> body = Map.of("province_id", provinceId);
        return callGhn(url, HttpMethod.POST, body);
    }

    public JsonNode getWards(int districtId) {
        String url = ghnConfig.getBaseUrl() + "/master-data/ward";
        Map<String, Object> body = Map.of("district_id", districtId);
        return callGhn(url, HttpMethod.POST, body);
    }

    public JsonNode getAvailableServices(int fromDistrictId, int toDistrictId) {
        String url = ghnConfig.getBaseUrl() + "/v2/shipping-order/available-services";
        Map<String, Object> body = Map.of(
                "shop_id", Integer.parseInt(ghnConfig.getShopId()),
                "from_district", fromDistrictId,
                "to_district", toDistrictId
        );
        return callGhn(url, HttpMethod.POST, body);
    }

    // ─── Shipping Fee ────────────────────────────────────────

    public BigDecimal calculateShippingFee(int toDistrictId, String toWardCode,
                                            int weight, long insuranceValue) {
        String url = ghnConfig.getBaseUrl() + "/v2/shipping-order/fee";
        Map<String, Object> body = new HashMap<>();
        body.put("service_type_id", 2); // 2 = E-Commerce Delivery
        body.put("from_district_id", ghnConfig.getFromDistrictId());
        body.put("from_ward_code", ghnConfig.getFromWardCode());
        body.put("to_district_id", toDistrictId);
        body.put("to_ward_code", toWardCode);
        body.put("weight", weight);       // gram
        body.put("length", 30);           // cm
        body.put("width", 20);
        body.put("height", 15);
        body.put("insurance_value", insuranceValue);

        JsonNode result = callGhn(url, HttpMethod.POST, body);
        if (result != null && result.has("total")) {
            return BigDecimal.valueOf(result.get("total").asLong());
        }
        log.warn("GHN fee calculation returned no total, defaulting to 30000");
        return BigDecimal.valueOf(30000); // fallback 30k
    }


    // ─── Internal: call GHN API ──────────────────────────────

    private JsonNode callGhn(String url, HttpMethod method, Map<String, Object> body) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("Token", ghnConfig.getToken());
            headers.set("ShopId", ghnConfig.getShopId());

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            ResponseEntity<String> response = ghnRestTemplate.exchange(url, method, entity, String.class);

            JsonNode root = objectMapper.readTree(response.getBody());
            if (root.has("code") && root.get("code").asInt() == 200) {
                return root.get("data");
            } else {
                log.error("GHN API error: {}", root);
                return null;
            }
        } catch (Exception e) {
            log.error("GHN API call failed: {} - {}", url, e.getMessage());
            return null;
        }
    }
}

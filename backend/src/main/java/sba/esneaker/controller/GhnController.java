package sba.esneaker.controller;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import sba.esneaker.service.GhnService;

import java.math.BigDecimal;
import java.util.Map;

@RestController
@RequestMapping("/api/ghn")
@RequiredArgsConstructor
public class GhnController {

    private final GhnService ghnService;

    @GetMapping("/provinces")
    public ResponseEntity<?> getProvinces() {
        JsonNode data = ghnService.getProvinces();
        return data != null ? ResponseEntity.ok(data) : ResponseEntity.internalServerError().body("GHN API error");
    }

    @GetMapping("/districts")
    public ResponseEntity<?> getDistricts(@RequestParam("province_id") int provinceId) {
        JsonNode data = ghnService.getDistricts(provinceId);
        return data != null ? ResponseEntity.ok(data) : ResponseEntity.internalServerError().body("GHN API error");
    }

    @PostMapping("/wards")
    public ResponseEntity<?> getWards(@RequestBody Map<String, Object> request) {
        int districtId = (int) request.getOrDefault("district_id", 0);
        JsonNode data = ghnService.getWards(districtId);
        return data != null ? ResponseEntity.ok(data) : ResponseEntity.internalServerError().body("GHN API error");
    }

    @PostMapping("/shipping-fee")
    public ResponseEntity<?> calculateShippingFee(@RequestBody Map<String, Object> request) {
        int toDistrictId = (int) request.getOrDefault("toDistrictId", 0);
        String toWardCode = (String) request.getOrDefault("toWardCode", "");
        int weight = (int) request.getOrDefault("weight", 500);
        long insuranceValue = Long.parseLong(request.getOrDefault("insuranceValue", 0).toString());

        BigDecimal fee = ghnService.calculateShippingFee(toDistrictId, toWardCode, weight, insuranceValue);
        return ResponseEntity.ok(Map.of("shippingFee", fee));

    }

    @GetMapping("/services")
    public ResponseEntity<?> getAvailableServices(
            @RequestParam("from_district") int fromDistrict,
            @RequestParam("to_district") int toDistrict) {
        JsonNode data = ghnService.getAvailableServices(fromDistrict, toDistrict);
        return data != null ? ResponseEntity.ok(data) : ResponseEntity.internalServerError().body("GHN API error");
    }
}

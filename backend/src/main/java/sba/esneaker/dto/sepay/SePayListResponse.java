package sba.esneaker.dto.sepay;

import lombok.Data;
import java.util.List;
import java.util.Map;

@Data
public class SePayListResponse {
    private Integer status;
    private String error;
    private Map<String, Boolean> messages;
    private List<SePayTransaction> transactions;
}

package sba.esneaker.service;

import sba.esneaker.dto.auth.RegisterRequest;

public interface OtpService {
    void registerInit(RegisterRequest request);
    RegisterRequest validateAndGetRegisterRequest(String email, String otp);
}

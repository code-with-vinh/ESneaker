package sba.esneaker.service;

import sba.esneaker.dto.auth.AuthResponse;
import sba.esneaker.dto.auth.LoginRequest;
import sba.esneaker.dto.auth.RegisterRequest;

import sba.esneaker.dto.auth.OtpConfirmRequest;

public interface AuthService {
    String registerInit(RegisterRequest request);
    AuthResponse registerConfirm(OtpConfirmRequest request);
    AuthResponse logout();
    AuthResponse login(LoginRequest request, String sessionId);
}

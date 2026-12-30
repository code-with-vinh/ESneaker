package sba.esneaker.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import sba.esneaker.dto.auth.AuthResponse;
import sba.esneaker.dto.auth.LoginRequest;
import sba.esneaker.dto.auth.RegisterRequest;
import sba.esneaker.service.AuthService;

import sba.esneaker.dto.auth.OtpConfirmRequest;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register/init")
    public ResponseEntity<?> registerInit(@RequestBody @Valid RegisterRequest request) {
        String message = authService.registerInit(request);
        return ResponseEntity.ok(Map.of("message", message));
    }

    @PostMapping("/register/confirm")
    public ResponseEntity<AuthResponse> registerConfirm(@RequestBody @Valid OtpConfirmRequest request) {
        return ResponseEntity.ok(authService.registerConfirm(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody @Valid LoginRequest request,
                                              @RequestHeader(value = "X-Session-ID", required = false) String sessionId) {
        return ResponseEntity.ok(authService.login(request, sessionId));
    }

    @PostMapping("/logout")
    public ResponseEntity<AuthResponse> logout() {
        return ResponseEntity.ok(authService.logout());
    }
}

package sba.esneaker.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import sba.esneaker.config.JwtProvider;
import sba.esneaker.dto.auth.AuthResponse;
import sba.esneaker.dto.auth.LoginRequest;
import sba.esneaker.dto.auth.RegisterRequest;
import sba.esneaker.model.User;
import sba.esneaker.model.enums.Role;
import sba.esneaker.model.enums.UserStatus;
import sba.esneaker.repository.UserRepository;
import sba.esneaker.security.CustomUserDetailsService;
import sba.esneaker.dto.auth.OtpConfirmRequest;
import sba.esneaker.service.OtpService;
import sba.esneaker.service.AuthService;
import sba.esneaker.service.CartService;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtProvider jwtProvider;
    private final CustomUserDetailsService customUserDetailsService;
    private final OtpService otpService;

    @Override
    public String registerInit(RegisterRequest request) {
        otpService.registerInit(request);
        return "Mã OTP đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư.";
    }
    private final CartService cartService;

    @Override
    public AuthResponse registerConfirm(OtpConfirmRequest request) {
        // Validation logic delegates to OtpService
        RegisterRequest registerRequest = otpService.validateAndGetRegisterRequest(request.getEmail(), request.getOtp());

        User newUser = User.builder()
                .email(registerRequest.getEmail())
                .password(passwordEncoder.encode(registerRequest.getPassword()))
                .fullName(registerRequest.getFullName())
                .role(Role.ROLE_USER)
                .phone(registerRequest.getPhone())
                .status(UserStatus.ACTIVE)
                .build();

        User saveUser = userRepository.save(newUser);

        UserDetails userDetails = customUserDetailsService.loadUserByUsername(saveUser.getEmail());
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                userDetails,
                null,
                userDetails.getAuthorities()
        );
        SecurityContextHolder.getContext().setAuthentication(authentication);

        String jwt = jwtProvider.generateToken(authentication);

        return AuthResponse.builder()
                .token(jwt)
                .message("Register success!")
                .id(saveUser.getId())
                .email(saveUser.getEmail())
                .fullName(saveUser.getFullName())
                .role(saveUser.getRole())
                .avatar(saveUser.getAvatar())
                .build();
    }

    @Override
    public AuthResponse login(LoginRequest request,  String sessionId) {
        String email = request.getEmail();
        String password = request.getPassword();
        System.out.println(email +" " + password);
        Authentication authentication = authenticate(email, password);
        SecurityContextHolder.getContext().setAuthentication(authentication);

        String jwt = jwtProvider.generateToken(authentication);

        User user = userRepository.findByEmail(email).orElseThrow();
        if(user.getStatus() == UserStatus.LOCKED||user.getStatus() == UserStatus.BANNED||user.getStatus() == UserStatus.INACTIVE) {
            throw new RuntimeException("Acc đã bị ban!");
        }
        if (sessionId != null) {
            cartService.mergeCart(user, sessionId);
        }

        // Update last login
        user.setLastLogin(LocalDateTime.now());
        userRepository.save(user);

        return AuthResponse.builder()
                .token(jwt)
                .message("Login success!")
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole())
                .avatar(user.getAvatar())
                .build();
    }

    private Authentication authenticate(String email, String password) {
        UserDetails userDetails = customUserDetailsService.loadUserByUsername(email);

        if (userDetails == null) {
            throw new RuntimeException("Invalid username or password");
        }
        if (!passwordEncoder.matches(password, userDetails.getPassword())) {
            throw new RuntimeException("Invalid username or password");
        }
        return new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
    }

    @Override
    public AuthResponse logout() {
        SecurityContextHolder.clearContext();
        return AuthResponse.builder()
                .message("Logout success!")
                .build();
    }
}

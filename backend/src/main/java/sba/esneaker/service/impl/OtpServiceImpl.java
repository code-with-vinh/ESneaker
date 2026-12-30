package sba.esneaker.service.impl;

import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import sba.esneaker.dto.auth.RegisterRequest;
import sba.esneaker.repository.UserRepository;
import sba.esneaker.service.OtpService;

import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class OtpServiceImpl implements OtpService {

    private final JavaMailSender mailSender;
    private final UserRepository userRepository;

    private static final long OTP_VALID_DURATION = 3 * 60 * 1000; // 3 minutes
    private static final long OTP_COOLDOWN_DURATION = 60 * 1000; // 60 seconds

    // Store OTP data temporarily
    private final ConcurrentHashMap<String, OtpData> otpStorage = new ConcurrentHashMap<>();

    // Scheduler to clean up memory
    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(1);

    @Data
    private static class OtpData {
        private String otp;
        private RegisterRequest registerRequest;
        private long expiryTime;
        private long createdAt;

        public OtpData(String otp, RegisterRequest registerRequest, long expiryTime, long createdAt) {
            this.otp = otp;
            this.registerRequest = registerRequest;
            this.expiryTime = expiryTime;
            this.createdAt = createdAt;
        }
    }

    @Override
    public void registerInit(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already exists!");
        }

        String email = request.getEmail();
        long now = System.currentTimeMillis();

        if (otpStorage.containsKey(email)) {
             OtpData existingData = otpStorage.get(email);
             if (now - existingData.getCreatedAt() < OTP_COOLDOWN_DURATION) {
                 long remainingSeconds = (OTP_COOLDOWN_DURATION - (now - existingData.getCreatedAt())) / 1000;
                 throw new RuntimeException("Vui lòng đợi " + remainingSeconds + " giây trước khi yêu cầu OTP mới.");
             }
        }

        String otp = String.format("%06d", new Random().nextInt(999999));
        OtpData otpData = new OtpData(otp, request, now + OTP_VALID_DURATION, now);
        otpStorage.put(email, otpData);

        sendOtpEmail(email, otp);

        // Schedule to remove expired OTP to prevent memory leak
        scheduler.schedule(() -> {
            OtpData stored = otpStorage.get(email);
            if (stored != null && stored.getOtp().equals(otp)) { // Only remove if it's the exact same request
                if (System.currentTimeMillis() > stored.getExpiryTime()) {
                    otpStorage.remove(email);
                }
            }
        }, OTP_VALID_DURATION, TimeUnit.MILLISECONDS);
    }

    @Override
    public RegisterRequest validateAndGetRegisterRequest(String email, String otp) {
        OtpData otpData = otpStorage.get(email);
        
        if (otpData == null) {
            throw new RuntimeException("Mã OTP không tồn tại hoặc đã hết hạn.");
        }

        if (System.currentTimeMillis() > otpData.getExpiryTime()) {
            otpStorage.remove(email);
            throw new RuntimeException("Mã OTP đã hết hạn.");
        }

        if (!otpData.getOtp().equals(otp)) {
            throw new RuntimeException("Mã OTP không chính xác.");
        }

        RegisterRequest request = otpData.getRegisterRequest();
        
        // Remove from storage after successful confirm
        otpStorage.remove(email);

        return request;
    }

    private void sendOtpEmail(String toEmail, String otp) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(toEmail);
        message.setSubject("Mã OTP xác nhận đăng ký tài khoản ESneaker");
        message.setText("Chào bạn,\n\nMã OTP của bạn để đăng ký tài khoản là: " + otp + "\nMã này có hiệu lực trong 3 phút.\n\nTrân trọng,\nĐội ngũ ESneaker");
        mailSender.send(message);
    }
}

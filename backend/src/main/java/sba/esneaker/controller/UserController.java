package sba.esneaker.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import sba.esneaker.dto.user.UpdateProfileRequest;
import sba.esneaker.dto.user.UserProfileResponse;
import sba.esneaker.service.UserService;

import java.security.Principal;

@RestController
@RequestMapping("/api/user/profile")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'STAFF', 'MANAGER')")
    public ResponseEntity<UserProfileResponse> getMyProfile(Principal principal) {
        return ResponseEntity.ok(userService.getMyProfile(principal.getName()));
    }

    @PutMapping
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'STAFF', 'MANAGER')")
    public ResponseEntity<UserProfileResponse> updateMyProfile(Principal principal, @RequestBody UpdateProfileRequest request) {
        return ResponseEntity.ok(userService.updateMyProfile(principal.getName(), request));
    }

    @PostMapping(value = "/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'STAFF', 'MANAGER')")
    public ResponseEntity<UserProfileResponse> uploadMyAvatar(
            Principal principal,
            @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(userService.uploadMyAvatar(principal.getName(), file));
    }
}

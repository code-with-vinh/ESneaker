package sba.esneaker.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.multipart.MultipartFile;
import sba.esneaker.dto.admin.UpdateUserByAdminRequest;
import sba.esneaker.dto.admin.UpdateUserStatusRequest;
import sba.esneaker.dto.user.UpdateProfileRequest;
import sba.esneaker.dto.user.UserProfileResponse;
import sba.esneaker.model.enums.Role;
import sba.esneaker.model.enums.UserStatus;

public interface UserService {
    UserProfileResponse getMyProfile(String email);
    UserProfileResponse updateMyProfile(String email, UpdateProfileRequest request);
    UserProfileResponse uploadMyAvatar(String email, MultipartFile file);
    Page<UserProfileResponse> getAllUsers(Pageable pageable);
    Page<UserProfileResponse> getAllUsersForAdmin(Role role, UserStatus status, String keyword, Pageable pageable);
    UserProfileResponse getUserById(Long id);
    UserProfileResponse updateUserStatus(Long id, UpdateUserStatusRequest request);
    UserProfileResponse updateUser(Long id, UpdateUserByAdminRequest request);
    UserProfileResponse uploadUserAvatar(Long id, MultipartFile file);
}

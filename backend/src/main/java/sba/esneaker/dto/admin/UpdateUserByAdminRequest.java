package sba.esneaker.dto.admin;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import sba.esneaker.model.enums.Role;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class UpdateUserByAdminRequest {
    private String fullName;
    private String phone;
    private String avatar;
    private Role role;
}

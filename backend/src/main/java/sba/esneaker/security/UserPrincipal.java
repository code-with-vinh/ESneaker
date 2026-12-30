package sba.esneaker.security;

import sba.esneaker.model.User;

public class UserPrincipal extends CustomUserDetails {

    public UserPrincipal(User user) {
        super(user);
    }

    public Long getId() {
        return getUser().getId();
    }

    public String getEmail() {
        return getUser().getEmail();
    }

    public String getFullName() {
        return getUser().getFullName();
    }
}


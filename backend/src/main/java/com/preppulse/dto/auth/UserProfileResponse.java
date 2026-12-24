package com.preppulse.dto.auth;

import com.preppulse.entity.RoleCategory;
import com.preppulse.entity.User;
import java.time.Instant;

public record UserProfileResponse(
        Long id,
        String username,
        String email,
        RoleCategory targetRole,
        Instant createdAt
) {
    public static UserProfileResponse from(User user) {
        return new UserProfileResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getTargetRole(),
                user.getCreatedAt()
        );
    }
}

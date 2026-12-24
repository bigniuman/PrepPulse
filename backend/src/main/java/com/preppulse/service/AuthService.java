package com.preppulse.service;

import com.preppulse.dto.auth.AuthResponse;
import com.preppulse.dto.auth.LoginRequest;
import com.preppulse.dto.auth.RegisterRequest;
import com.preppulse.dto.auth.UserProfileResponse;
import com.preppulse.entity.RoleCategory;
import com.preppulse.entity.User;
import com.preppulse.exception.ConflictException;
import com.preppulse.exception.ResourceNotFoundException;
import com.preppulse.repository.UserRepository;
import com.preppulse.security.JwtService;
import com.preppulse.security.UserPrincipal;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        String normalizedUsername = request.username().trim();

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists.");
        }
        if (userRepository.existsByUsernameIgnoreCase(normalizedUsername)) {
            throw new ConflictException("This username is already taken.");
        }

        User user = new User();
        user.setUsername(normalizedUsername);
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setTargetRole(request.targetRole() != null ? request.targetRole() : RoleCategory.SOFTWARE_ENGINEERING);

        User saved = userRepository.save(user);
        String token = jwtService.generateToken(new UserPrincipal(saved));
        return AuthResponse.of(token, UserProfileResponse.from(saved));
    }

    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.password())
        );

        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));
        String token = jwtService.generateToken(new UserPrincipal(user));
        return AuthResponse.of(token, UserProfileResponse.from(user));
    }

    public UserProfileResponse getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));
        return UserProfileResponse.from(user);
    }
}

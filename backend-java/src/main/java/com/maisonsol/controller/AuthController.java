package com.maisonsol.controller;

import com.maisonsol.model.AuthModels;
import jakarta.validation.Valid;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final Map<String, AuthModels.UserProfile> users = new ConcurrentHashMap<>();

    @PostMapping("/login")
    public ResponseEntity<AuthModels.UserProfile> login(@Valid @RequestBody AuthModels.LoginRequest request) {
        AuthModels.UserProfile existing = users.get(request.email().trim().toLowerCase());
        if (existing != null) {
            return ResponseEntity.ok(existing);
        }
        String localPart = request.email().split("@")[0].replace(".", " ");
        String displayName = localPart.isBlank()
                ? "New Way Member"
                : Character.toUpperCase(localPart.charAt(0)) + localPart.substring(1);
        return ResponseEntity.ok(new AuthModels.UserProfile(displayName, request.email().trim()));
    }

    @PostMapping("/signup")
    public ResponseEntity<AuthModels.UserProfile> signup(@Valid @RequestBody AuthModels.SignupRequest request) {
        AuthModels.UserProfile profile = new AuthModels.UserProfile(
                request.name().trim(),
                request.email().trim()
        );
        users.put(request.email().trim().toLowerCase(), profile);
        return ResponseEntity.ok(profile);
    }
}

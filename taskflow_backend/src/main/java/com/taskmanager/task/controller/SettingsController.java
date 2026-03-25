package com.taskmanager.task.controller;

import com.taskmanager.task.dto.*;
import com.taskmanager.task.model.User;
import com.taskmanager.task.model.UserPreferences;
import com.taskmanager.task.service.SettingsService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;

// ⬇️ ADDED imports for DTO response views
import com.taskmanager.task.dto.ProfileView;
import com.taskmanager.task.dto.PreferencesView;

@RestController
@CrossOrigin
@RequestMapping("/api/users/me")
public class SettingsController {

    private final SettingsService svc;

    public SettingsController(SettingsService svc) {
        this.svc = svc;
    }

    // helper to extract current JWT jti (put it in JwtService / filter and expose on request attr)
    private String currentJti(HttpServletRequest req) {
        return (String) req.getAttribute("jwt_jti");
    }

    // --- profile ---
    // ⬇️ CHANGED return type: User -> ProfileView
    @PatchMapping("/profile")
    public ProfileView updateProfile(@RequestBody UserProfileUpdate req, Principal p) {
        return svc.updateProfile(p.getName(), req);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMe(@RequestBody Map<String,String> body, Principal p, HttpServletRequest req) {
        String confirmEmail = body.getOrDefault("confirmEmail", "");
        svc.deleteMe(p.getName(), confirmEmail, currentJti(req));
    }

    // --- password ---
    @PatchMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@RequestBody PasswordChangeRequest req, Principal p) {
        svc.changePassword(p.getName(), req);
    }

    // --- preferences (theme + notifications) ---
    // ⬇️ CHANGED return type: UserPreferences -> PreferencesView
    @PatchMapping("/preferences")
    public PreferencesView updatePreferences(@RequestBody PreferencesUpdate req, Principal p) {
        return svc.updatePreferences(p.getName(), req);
    }

    // --- sessions ---
    @GetMapping("/sessions")
    public List<SessionView> sessions(Principal p, HttpServletRequest req) {
        return svc.listSessions(p.getName(), currentJti(req));
    }

    @DeleteMapping("/sessions/{jti}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revoke(@PathVariable String jti, Principal p) {
        svc.revoke(p.getName(), jti);
    }

    @DeleteMapping("/sessions")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revokeAllOthers(Principal p, HttpServletRequest req) {
        svc.revokeAllOthers(p.getName(), currentJti(req));
    }
}
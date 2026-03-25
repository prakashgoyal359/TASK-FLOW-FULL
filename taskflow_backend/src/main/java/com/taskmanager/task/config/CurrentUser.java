package com.taskmanager.task.config;

import com.taskmanager.task.model.User;
import com.taskmanager.task.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

@Component
public class CurrentUser {

    private final UserRepository userRepository;

    public CurrentUser(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    private Authentication auth() {
        Authentication a = SecurityContextHolder.getContext().getAuthentication();
        if (a == null) throw new IllegalStateException("Unauthenticated");
        return a;
    }

    private Object principal() { return auth().getPrincipal(); }

    private String usernameFromPrincipal(Object p) {
        if (p instanceof Jwt jwt) return jwt.getSubject();
        if (p instanceof UserDetails ud) return ud.getUsername();
        if (p instanceof String s) return s; // sometimes "anonymousUser" or username string
        throw new IllegalStateException("Unsupported principal: " + p.getClass());
    }

    public Long id() {
        Object p = principal();
        if (p instanceof Jwt jwt) {
            Object v = jwt.getClaim("userId");
            if (v != null) return Long.valueOf(v.toString());
            // fallback: some systems put numeric id as subject
            try { return Long.valueOf(jwt.getSubject()); } catch (Exception ignored) {}
        }
        String email = usernameFromPrincipal(p);
        return userRepository.findByEmail(email)
                .map(User::getId)
                .orElseThrow(() -> new IllegalStateException("User not found for email: " + email));
    }

    public String email() {
        return usernameFromPrincipal(principal());
    }

    public String fullName() {
        Object p = principal();
        if (p instanceof Jwt jwt) {
            Object name = jwt.getClaim("fullName");
            if (name != null) return name.toString();
        }
        return userRepository.findByEmail(email())
                .map(User::getFullName)
                .orElse("");
    }

    public String role() {
        Object p = principal();
        if (p instanceof Jwt jwt) {
            Object role = jwt.getClaim("role");
            if (role != null) return role.toString();
        }
        return userRepository.findByEmail(email())
                .map(u -> u.getRole().name())
                .orElse("VIEWER");
    }
}
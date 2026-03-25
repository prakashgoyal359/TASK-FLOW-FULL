//package com.taskmanager.task.config;
//
//import io.jsonwebtoken.*;
//import io.jsonwebtoken.security.Keys;
//import org.springframework.beans.factory.annotation.Value;
//import org.springframework.stereotype.Service;
//import java.security.Key;
//import java.util.Date;
//import java.util.Map;
//
//@Service
//public class JwtService {
//
//    @Value("${jwt.secret}")
//    private String secret;
//
//    @Value("${jwt.expiration}")
//    private long expiration;
//
//  public String generateToken(String email)
//    public String generateToken(String email, Long userId, String fullName, String role) {
//        Key key = Keys.hmacShaKeyFor(secret.getBytes());
//
//        return Jwts.builder()
//                .setSubject(email)
//
//.addClaims(Map.of(
//                    "userId", userId,
//                    "fullName", fullName,
//                    "role", role
//                ))
//
//                .setIssuedAt(new Date())
//                .setExpiration(new Date(System.currentTimeMillis() + expiration))
//                .signWith(key)
//                .compact();
//    }
//
//    public String extractEmail(String token) {
//        Key key = Keys.hmacShaKeyFor(secret.getBytes());
//        return Jwts.parserBuilder()
//                .setSigningKey(key)
//                .build()
//                .parseClaimsJws(token)
//                .getBody()
//                .getSubject();
//    }
//}



package com.taskmanager.task.config;

import com.taskmanager.task.model.User;
import com.taskmanager.task.model.UserSession;
import com.taskmanager.task.repository.TokenBlocklistRepository;
import com.taskmanager.task.repository.UserSessionRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Date;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class JwtService {

    @Value("${jwt.secret}")
    private String secret;

    /** Token lifetime in milliseconds */
    @Value("${jwt.expiration}")
    private long expiration;

    private final TokenBlocklistRepository blockRepo;
    private final UserSessionRepository sessionRepo;

    public JwtService(TokenBlocklistRepository blockRepo, UserSessionRepository sessionRepo) {
        this.blockRepo = blockRepo;
        this.sessionRepo = sessionRepo;
    }

    /* =========================
       Token creation + parsing
       ========================= */

    private Key key() {
        // Secret must be at least 256-bit for HS256; ensure your property is long enough.
        return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    /** Issue a JWT with jti + iat + exp and your custom claims. */
    public String generateToken(String email, Long userId, String fullName, String role) {
        final String jti = UUID.randomUUID().toString();
        final Date now = new Date();
        final Date exp = new Date(now.getTime() + expiration);

        return Jwts.builder()
                .setSubject(email)
                .setId(jti)                        // <-- jti
                .setIssuedAt(now)                  // <-- iat
                .setExpiration(exp)                // <-- exp
                .addClaims(Map.of(
                        "userId", userId,
                        "fullName", fullName,
                        "role", role
                ))
                .signWith(key())
                .compact();
    }

    /** Parse and return claims; throws if invalid/expired. */
    private Claims parseClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(key())
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    public String extractEmail(String token) {
        return parseClaims(token).getSubject();
    }

    /** Get JWT ID (jti) from token. */
    public String getJti(String token) {
        return parseClaims(token).getId();
    }

    /** Get issued-at as Instant from token. */
    public Instant getIatInstant(String token) {
        Date iat = parseClaims(token).getIssuedAt();
        return (iat != null) ? iat.toInstant() : null;
    }

    /** Get expiration Instant for this jti, derived from the session's issuedAt + configured lifetime.
     *  Used by SettingsService when creating a blocklist record without holding the token string.
     */
    public Instant getExpInstant(String jti) {
        Optional<UserSession> opt = sessionRepo.findById(jti);
        if (opt.isPresent()) {
            Instant issuedAt = opt.get().getIssuedAt();
            if (issuedAt != null) return issuedAt.plusMillis(expiration);
        }
        // Fallback (should rarely happen): assume now + lifetime
        return Instant.now().plusMillis(expiration);
    }

    /* ============================================
       Utility invoked from your JwtAuth filter
       - checks blocklist
       - sets request attribute "jwt_jti"
       - upserts/updates user_sessions
       ============================================ */

    public void registerRequestContextAndSession(HttpServletRequest request, String token, User userEntity) {
        // 1) Extract jti and verify not blocklisted
        String jti = getJti(token);
        if (jti == null || jti.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid token (missing jti)");
        }
        if (blockRepo.existsById(jti)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token revoked");
        }

        // 2) Expose jti to controllers (SettingsController needs it)
        request.setAttribute("jwt_jti", jti);

        // 3) Upsert session entry
        Instant issuedAt = getIatInstant(token);
        Instant now = Instant.now();

        UserSession session = sessionRepo.findById(jti).orElseGet(() -> {
            UserSession s = new UserSession();
            s.setJti(jti);
            s.setUser(userEntity);
            s.setIssuedAt(issuedAt != null ? issuedAt : now);
            s.setDevice(parseDevice(request));
            s.setIp(getClientIp(request));
            return s;
        });

        session.setLastActive(now);
        // If device/IP were empty previously, refresh with current hints
        if (session.getDevice() == null || session.getDevice().isBlank()) {
            session.setDevice(parseDevice(request));
        }
        if (session.getIp() == null || session.getIp().isBlank()) {
            session.setIp(getClientIp(request));
        }

        sessionRepo.save(session);
    }

    /* =========================
       Small request helpers
       ========================= */

    private String parseDevice(HttpServletRequest req) {
        String ua = req.getHeader("User-Agent");
        if (ua == null) return "Unknown device";
        // keep it simple: browser + OS hints
        String s = ua;
        // Trim long strings to avoid DB bloat
        return s.length() > 110 ? s.substring(0, 110) : s;
    }

    private String getClientIp(HttpServletRequest req) {
        String ip = req.getHeader("X-Forwarded-For");
        if (ip == null || ip.isBlank()) ip = req.getRemoteAddr();
        // If XFF has a list, take first
        if (ip != null && ip.contains(",")) ip = ip.split(",")[0].trim();
        return ip;
    }
}



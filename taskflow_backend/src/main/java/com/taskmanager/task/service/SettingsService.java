package com.taskmanager.task.service;

import com.taskmanager.task.config.JwtService;
import com.taskmanager.task.dto.*;
import com.taskmanager.task.model.*;
import com.taskmanager.task.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

// ⬇️ ADDED imports for DTO response views
import com.taskmanager.task.dto.ProfileView;
import com.taskmanager.task.dto.PreferencesView;

@Service
public class SettingsService {

    private final UserRepository userRepo;
    private final UserPreferencesRepository prefRepo;
    private final TokenBlocklistRepository blockRepo;
    private final UserSessionRepository sessionRepo;
    private final PasswordEncoder encoder;
    private final JwtService jwt; // your existing service that knows how to read jti/exp from token

    public SettingsService(UserRepository userRepo,
                           UserPreferencesRepository prefRepo,
                           TokenBlocklistRepository blockRepo,
                           UserSessionRepository sessionRepo,
                           PasswordEncoder encoder,
                           JwtService jwt) {
        this.userRepo = userRepo;
        this.prefRepo = prefRepo;
        this.blockRepo = blockRepo;
        this.sessionRepo = sessionRepo;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    // ---------- profile ----------
    // ⬇️ CHANGED return type: User -> ProfileView
    public ProfileView updateProfile(String email, UserProfileUpdate req) {
        User me = userRepo.findByEmail(email).orElseThrow();

        // if changing email, verify current password
        if (!me.getEmail().equalsIgnoreCase(req.email)) {
            if (req.currentPassword == null || !encoder.matches(req.currentPassword, me.getPassword())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
            }
        }

        me.setFullName(req.fullName);
        me.setEmail(req.email);

        UserPreferences p = prefRepo.findById(me.getId()).orElseGet(() -> {
            UserPreferences np = new UserPreferences();
            np.setUser(me);
            return np;
        });
        if (req.avatarColour != null && !req.avatarColour.isBlank()) p.setAvatarColour(req.avatarColour);
        p.setBio(req.bio);
        prefRepo.save(p);

        userRepo.save(me);

        // ⬇️ Return DTO
        return toProfileView(me, p);
    }

    public void deleteMe(String email, String confirmEmail, String currentJti) {
        User me = userRepo.findByEmail(email).orElseThrow();
        if (!me.getEmail().equalsIgnoreCase(confirmEmail)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email confirmation mismatch");
        }

        // revoke the current token first so logout is enforced
        Instant exp = jwt.getExpInstant(currentJti);
        TokenBlocklist b = new TokenBlocklist();
        b.setJti(currentJti);
        b.setUser(me);
        b.setExpiresAt(exp);
        blockRepo.save(b);

        userRepo.delete(me); // cascades to user_preferences
    }

    // ---------- password ----------
    public void changePassword(String email, PasswordChangeRequest req) {
        User me = userRepo.findByEmail(email).orElseThrow();
        if (!encoder.matches(req.currentPassword, me.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        me.setPassword(encoder.encode(req.newPassword));
        userRepo.save(me);
    }

    // ---------- preferences (theme + notifications) ----------
    // ⬇️ CHANGED return type: UserPreferences -> PreferencesView
    public PreferencesView updatePreferences(String email, PreferencesUpdate req) {
        User me = userRepo.findByEmail(email).orElseThrow();
        UserPreferences p = prefRepo.findById(me.getId()).orElseGet(() -> {
            UserPreferences np = new UserPreferences();
            np.setUser(me);
            return np;
        });

        if (req.theme != null) p.setTheme(req.theme);
        if (req.notifyAssigned != null) p.setNotifyAssigned(req.notifyAssigned);
        if (req.notifyComment  != null) p.setNotifyComment(req.notifyComment);
        if (req.notifySubtask  != null) p.setNotifySubtask(req.notifySubtask);
        if (req.notifyOverdue  != null) p.setNotifyOverdue(req.notifyOverdue);
        if (req.notifyTeam     != null) p.setNotifyTeam(req.notifyTeam);
        if (req.avatarColour   != null && !req.avatarColour.isBlank()) p.setAvatarColour(req.avatarColour);
        if (req.bio != null) p.setBio(req.bio);

        p = prefRepo.save(p);

        // ⬇️ Return DTO
        return toPreferencesView(p);
    }

    // ---------- sessions / revoke ----------
    public List<SessionView> listSessions(String email, String currentJti) {
        User me = userRepo.findByEmail(email).orElseThrow();
        return sessionRepo.findByUserOrderByLastActiveDesc(me).stream().map(s -> {
            SessionView v = new SessionView();
            v.jti = s.getJti();
            v.device = s.getDevice();
            v.ip = s.getIp();
            v.issuedAt = s.getIssuedAt();
            v.lastActive = s.getLastActive();
            v.current = s.getJti().equals(currentJti);
            return v;
        }).toList();
    }

    public void revoke(String email, String jti) {
        User me = userRepo.findByEmail(email).orElseThrow();
        UserSession s = sessionRepo.findById(jti)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        if (!s.getUser().getId().equals(me.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your session");
        }
        if (!blockRepo.existsById(jti)) {
            TokenBlocklist b = new TokenBlocklist();
            b.setJti(jti);
            b.setUser(me);
            b.setExpiresAt(jwt.getExpInstant(jti));
            blockRepo.save(b);
        }
    }

    public void revokeAllOthers(String email, String currentJti) {
        User me = userRepo.findByEmail(email).orElseThrow();
        sessionRepo.findByUserOrderByLastActiveDesc(me).forEach(s -> {
            if (!s.getJti().equals(currentJti) && !blockRepo.existsById(s.getJti())) {
                TokenBlocklist b = new TokenBlocklist();
                b.setJti(s.getJti());
                b.setUser(me);
                b.setExpiresAt(jwt.getExpInstant(s.getJti()));
                blockRepo.save(b);
            }
        });
    }

    /* ================== NEW: lightweight mappers ================== */
    private ProfileView toProfileView(User u, UserPreferences p) {
        ProfileView v = new ProfileView();
        v.id = u.getId();
        v.fullName = u.getFullName();
        v.email = u.getEmail();
        v.avatarColour = (p != null ? p.getAvatarColour() : null);
        v.bio = (p != null ? p.getBio() : null);
        return v;
    }

    private PreferencesView toPreferencesView(UserPreferences p) {
        PreferencesView v = new PreferencesView();
        if (p != null) {
            v.theme = p.getTheme();
            v.notifyAssigned = p.isNotifyAssigned();
            v.notifyComment  = p.isNotifyComment();
            v.notifySubtask  = p.isNotifySubtask();
            v.notifyOverdue  = p.isNotifyOverdue();
            v.notifyTeam     = p.isNotifyTeam();
            v.avatarColour   = p.getAvatarColour();
            v.bio            = p.getBio();
        }
        return v;
    }
}
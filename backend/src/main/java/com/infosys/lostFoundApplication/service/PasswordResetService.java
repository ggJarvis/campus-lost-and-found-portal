package com.infosys.lostFoundApplication.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import java.util.concurrent.CompletableFuture;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.infosys.lostFoundApplication.bean.LostfoundUser;
import com.infosys.lostFoundApplication.bean.PasswordResetToken;
import com.infosys.lostFoundApplication.dao.LostfoundUserRepository;
import com.infosys.lostFoundApplication.dao.PasswordResetTokenRepository;

@Service
public class PasswordResetService {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetService.class);
    private static final long VALID_FOR = 30 * 60 * 1000L;
    private static final long COOLDOWN = 2 * 60 * 1000L;
    private static final String BAD_LINK = "This reset link is invalid or has expired.";

    @Autowired
    private LostfoundUserRepository users;

    @Autowired
    private PasswordResetTokenRepository tokens;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private MailService mail;

    @Value("${APP_URL:http://localhost:3535}")
    private String appUrl;

    private final SecureRandom random = new SecureRandom();

    // Runs in the background so the reply time doesn't reveal whether the account exists
    public void requestReset(String username) {
        if (username == null || username.isBlank()) return;
        CompletableFuture.runAsync(() -> createAndSend(username.trim()))
                .exceptionally(e -> {
                    log.error("Password reset request failed: {}", e.getMessage());
                    return null;
                });
    }

    private void createAndSend(String username) {
        LostfoundUser user = users.findById(username).orElse(null);
        if (user == null || user.getEmail() == null || user.getEmail().isBlank()) return;

        long now = System.currentTimeMillis();
        boolean tooSoon = tokens.findById(user.getUsername())
                .map(t -> now - t.getCreatedAt() < COOLDOWN)
                .orElse(false);
        if (tooSoon) return;

        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        tokens.save(new PasswordResetToken(user.getUsername(), hash(token), now, now + VALID_FOR));

        String link = appUrl + "/reset-password#" + token;

        // Local testing without a Brevo key: show the link in the log, never on the live site
        if (!mail.isConfigured() && appUrl.startsWith("http://localhost")) {
            log.info("Password reset link (local only): {}", link);
            return;
        }

        mail.send(user.getEmail(), "Reset your Lost & Found password",
                "Hello,\n\nOpen this link to set a new password for your account \""
                        + user.getUsername() + "\":\n" + link
                        + "\n\nThe link works once and expires in 30 minutes."
                        + " If you didn't ask for it, ignore this email.");
    }

    @Transactional
    public LostfoundUser resetPassword(String token, String newPassword) {
        LostfoundUserService.requireValidPassword(newPassword);
        if (token == null || token.isBlank()) throw new IllegalArgumentException(BAD_LINK);

        String tokenHash = hash(token);
        PasswordResetToken saved = tokens.findByTokenHash(tokenHash)
                .orElseThrow(() -> new IllegalArgumentException(BAD_LINK));

        // The delete count makes sure two requests can't both use the same link
        if (saved.getExpiresAt() < System.currentTimeMillis() || tokens.deleteByTokenHash(tokenHash) != 1) {
            throw new IllegalArgumentException(BAD_LINK);
        }

        LostfoundUser user = users.findById(saved.getUsername())
                .orElseThrow(() -> new IllegalArgumentException(BAD_LINK));
        user.setPassword(passwordEncoder.encode(newPassword));
        return users.save(user);
    }

    private static String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}

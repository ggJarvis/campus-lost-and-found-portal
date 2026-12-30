package com.infosys.lostFoundApplication.bean;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;

// One active reset token per user; only the token's hash is stored
@Entity
public class PasswordResetToken {

    @Id
    private String username;

    @Column(unique = true, nullable = false, length = 64)
    private String tokenHash;

    private long createdAt;
    private long expiresAt;

    public PasswordResetToken() {
    }

    public PasswordResetToken(String username, String tokenHash, long createdAt, long expiresAt) {
        this.username = username;
        this.tokenHash = tokenHash;
        this.createdAt = createdAt;
        this.expiresAt = expiresAt;
    }

    public String getUsername() { return username; }
    public long getCreatedAt() { return createdAt; }
    public long getExpiresAt() { return expiresAt; }
}

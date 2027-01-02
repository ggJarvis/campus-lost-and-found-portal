package com.infosys.lostFoundApplication.bean;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

// A student's request to have a found item matched to their own lost report
@Entity
public class Claim {

    public static final String PENDING = "PENDING";
    public static final String APPROVED = "APPROVED";
    public static final String REJECTED = "REJECTED";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String foundItemId;
    private String lostItemId;
    private String claimant;
    @Column(length = 500)
    private String details;
    private String status;
    private long createdAt;

    public Claim() {
    }

    public Claim(String foundItemId, String lostItemId, String claimant, String details) {
        this.foundItemId = foundItemId;
        this.lostItemId = lostItemId;
        this.claimant = claimant;
        this.details = details;
        this.status = PENDING;
        this.createdAt = System.currentTimeMillis();
    }

    public Long getId() { return id; }
    public String getFoundItemId() { return foundItemId; }
    public String getLostItemId() { return lostItemId; }
    public String getClaimant() { return claimant; }
    public String getDetails() { return details; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public long getCreatedAt() { return createdAt; }
}

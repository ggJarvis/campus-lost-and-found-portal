package com.infosys.lostFoundApplication.dao;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.infosys.lostFoundApplication.bean.Claim;

public interface ClaimRepository extends JpaRepository<Claim, Long> {
    List<Claim> findByStatusOrderByCreatedAtAsc(String status);
    List<Claim> findByClaimantOrderByCreatedAtDesc(String claimant);
    boolean existsByClaimantAndFoundItemIdAndStatus(String claimant, String foundItemId, String status);
}

package com.infosys.lostFoundApplication.service;

import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.NoSuchElementException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.infosys.lostFoundApplication.bean.Claim;
import com.infosys.lostFoundApplication.bean.FoundItem;
import com.infosys.lostFoundApplication.bean.LostItem;
import com.infosys.lostFoundApplication.bean.MatchItem;
import com.infosys.lostFoundApplication.bean.MatchItemId;
import com.infosys.lostFoundApplication.dao.ClaimRepository;
import com.infosys.lostFoundApplication.dao.FoundItemRepository;
import com.infosys.lostFoundApplication.dao.LostfoundUserRepository;
import com.infosys.lostFoundApplication.dao.LostItemRepository;
import com.infosys.lostFoundApplication.dao.MatchItemRepository;

@Service
public class MatchItemService {

    // Thrown when either item already belongs to a match
    public static class AlreadyMatchedException extends RuntimeException {
        private static final long serialVersionUID = 1L;

        public AlreadyMatchedException(String message) {
            super(message);
        }
    }

    @Autowired
    private LostItemRepository lostItems;

    @Autowired
    private FoundItemRepository foundItems;

    @Autowired
    private MatchItemRepository matches;

    @Autowired
    private ClaimRepository claims;

    @Autowired
    private LostfoundUserRepository users;

    @Autowired
    private MailService mail;

    // Only the two IDs come from the request. Everything else is read from the
    // saved reports, and all three writes succeed or fail together.
    @Transactional
    public MatchItem confirmMatch(String lostItemId, String foundItemId) {
        if (lostItemId == null || foundItemId == null) {
            throw new IllegalArgumentException("Choose a lost item and a found item.");
        }
        LostItem lost = lostItems.findById(lostItemId)
                .orElseThrow(() -> new NoSuchElementException("Lost item not found."));
        FoundItem found = foundItems.findById(foundItemId)
                .orElseThrow(() -> new NoSuchElementException("Found item not found."));
        if (Boolean.TRUE.equals(lost.getStatus()) || Boolean.TRUE.equals(found.getStatus())) {
            throw new AlreadyMatchedException("One of these items has already been matched.");
        }
        lost.setStatus(true);
        found.setStatus(true);
        lostItems.save(lost);
        foundItems.save(found);
        MatchItem match = new MatchItem(new MatchItemId(lostItemId, foundItemId),
                lost.getLostItemName(), lost.getCategory(), lost.getUsername(), found.getUsername());
        matches.save(match);
        closeClaims(lostItemId, foundItemId);
        return match;
    }

    // Emails are sent after the match is committed, in the background
    public void notifyMatch(MatchItem match) {
        for (String username : new LinkedHashSet<>(Arrays.asList(match.getLostUsername(), match.getFoundUsername()))) {
            if (username != null) {
                users.findById(username)
                        .ifPresent(user -> mail.sendMatched(user.getEmail(), match.getItemName()));
            }
        }
    }

    // The claim for exactly this pair is approved; others for either item can no longer succeed
    private void closeClaims(String lostItemId, String foundItemId) {
        for (Claim claim : claims.findByStatusOrderByCreatedAtAsc(Claim.PENDING)) {
            boolean sameLost = lostItemId.equals(claim.getLostItemId());
            boolean sameFound = foundItemId.equals(claim.getFoundItemId());
            if (sameLost || sameFound) {
                claim.setStatus(sameLost && sameFound ? Claim.APPROVED : Claim.REJECTED);
                claims.save(claim);
            }
        }
    }
}

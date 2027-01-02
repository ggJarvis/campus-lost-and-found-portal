package com.infosys.lostFoundApplication.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.infosys.lostFoundApplication.bean.Claim;
import com.infosys.lostFoundApplication.bean.FoundItem;
import com.infosys.lostFoundApplication.bean.LostItem;
import com.infosys.lostFoundApplication.bean.MatchItem;
import com.infosys.lostFoundApplication.dao.ClaimRepository;
import com.infosys.lostFoundApplication.dao.FoundItemRepository;
import com.infosys.lostFoundApplication.dao.LostItemRepository;
import com.infosys.lostFoundApplication.service.MatchItemService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/lostfound")
public class ClaimController {

    private static final int MAX_DETAILS = 500;

    @Autowired
    private ClaimRepository claims;
    @Autowired
    private FoundItemRepository foundItems;
    @Autowired
    private LostItemRepository lostItems;
    @Autowired
    private MatchItemService matching;

    // Open found items reported by other people. Colour, brand, photo and finder are
    // left out on purpose, so a claimant has to describe the item themselves
    @GetMapping("/browse")
    public ResponseEntity<?> browse(HttpSession session) {
        String user = (String) session.getAttribute("userId");
        if (user == null) return error(HttpStatus.UNAUTHORIZED, "Please log in.");

        return ResponseEntity.ok(foundItems.findByStatusFalse().stream()
                .filter(f -> !user.equals(f.getUsername()))
                .map(f -> Map.of(
                        "foundItemId", f.getFoundItemId(),
                        "name", text(f.getFoundItemName()),
                        "category", text(f.getCategory()),
                        "location", text(f.getLocation()),
                        "foundDate", text(f.getFoundDate())))
                .toList());
    }

    @PostMapping("/claim")
    public synchronized ResponseEntity<String> create(@RequestBody Map<String, String> body, HttpSession session) {
        String user = (String) session.getAttribute("userId");
        if (user == null) return error(HttpStatus.UNAUTHORIZED, "Please log in.");

        String foundId = text(body.get("foundItemId"));
        String lostId = text(body.get("lostItemId"));
        String details = text(body.get("details")).trim();
        if (details.isEmpty() || details.length() > MAX_DETAILS) {
            return error(HttpStatus.BAD_REQUEST, "Describe how you know it is yours (up to 500 characters).");
        }

        FoundItem found = foundItems.findById(foundId).orElse(null);
        LostItem lost = lostItems.findById(lostId).orElse(null);
        if (found == null) return error(HttpStatus.NOT_FOUND, "Found item not found.");
        if (lost == null || !user.equals(lost.getUsername())) {
            return error(HttpStatus.BAD_REQUEST, "Choose one of your own lost reports.");
        }
        if (user.equals(found.getUsername())) {
            return error(HttpStatus.BAD_REQUEST, "You reported this item yourself.");
        }
        if (Boolean.TRUE.equals(found.getStatus()) || Boolean.TRUE.equals(lost.getStatus())) {
            return error(HttpStatus.CONFLICT, "One of these items has already been matched.");
        }
        if (claims.existsByClaimantAndFoundItemIdAndStatus(user, foundId, Claim.PENDING)) {
            return error(HttpStatus.CONFLICT, "You have already claimed this item.");
        }

        claims.save(new Claim(foundId, lostId, user, details));
        return ResponseEntity.ok("Claim sent");
    }

    @GetMapping("/claim/mine")
    public ResponseEntity<?> mine(HttpSession session) {
        String user = (String) session.getAttribute("userId");
        if (user == null) return error(HttpStatus.UNAUTHORIZED, "Please log in.");
        return ResponseEntity.ok(claims.findByClaimantOrderByCreatedAtDesc(user));
    }

    // Pending claims, each with both reports so the admin can compare them
    @GetMapping("/claim")
    public ResponseEntity<?> pending(HttpSession session) {
        ResponseEntity<String> denied = checkAdmin(session);
        if (denied != null) return denied;

        List<Map<String, Object>> result = claims.findByStatusOrderByCreatedAtAsc(Claim.PENDING).stream()
                .map(c -> {
                    Map<String, Object> row = new HashMap<>();
                    row.put("claim", c);
                    row.put("lost", lostItems.findById(c.getLostItemId()).orElse(null));
                    row.put("found", foundItems.findById(c.getFoundItemId()).orElse(null));
                    return row;
                })
                .toList();
        return ResponseEntity.ok(result);
    }

    @PostMapping("/claim/{id}/approve")
    public ResponseEntity<String> approve(@PathVariable Long id, HttpSession session) {
        ResponseEntity<String> denied = checkAdmin(session);
        if (denied != null) return denied;

        try {
            MatchItem match;
            synchronized (matching) {
                Claim claim = claims.findById(id)
                        .filter(c -> Claim.PENDING.equals(c.getStatus()))
                        .orElseThrow(() -> new NoSuchElementException("This claim is no longer pending."));
                // also marks this claim approved and closes competing ones
                match = matching.confirmMatch(claim.getLostItemId(), claim.getFoundItemId());
            }
            matching.notifyMatch(match);
            return ResponseEntity.ok("Approved");
        } catch (NoSuchElementException e) {
            return error(HttpStatus.NOT_FOUND, e.getMessage());
        } catch (MatchItemService.AlreadyMatchedException e) {
            return error(HttpStatus.CONFLICT, e.getMessage());
        }
    }

    @PostMapping("/claim/{id}/reject")
    public ResponseEntity<String> reject(@PathVariable Long id, HttpSession session) {
        ResponseEntity<String> denied = checkAdmin(session);
        if (denied != null) return denied;

        synchronized (matching) {
            Claim claim = claims.findById(id).orElse(null);
            if (claim == null || !Claim.PENDING.equals(claim.getStatus())) {
                return error(HttpStatus.NOT_FOUND, "This claim is no longer pending.");
            }
            claim.setStatus(Claim.REJECTED);
            claims.save(claim);
        }
        return ResponseEntity.ok("Rejected");
    }

    private ResponseEntity<String> checkAdmin(HttpSession session) {
        if (session.getAttribute("userId") == null) return error(HttpStatus.UNAUTHORIZED, "Please log in.");
        if (!"Admin".equals(session.getAttribute("role"))) return error(HttpStatus.FORBIDDEN, "Admin access required.");
        return null;
    }

    private static ResponseEntity<String> error(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(message);
    }

    private static String text(String value) {
        return value == null ? "" : value;
    }
}

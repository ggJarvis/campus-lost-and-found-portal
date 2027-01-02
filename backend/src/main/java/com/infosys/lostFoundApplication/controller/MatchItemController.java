package com.infosys.lostFoundApplication.controller;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.infosys.lostFoundApplication.bean.MatchItem;
import com.infosys.lostFoundApplication.bean.MatchItemDTO;
import com.infosys.lostFoundApplication.dao.MatchItemDao;
import com.infosys.lostFoundApplication.service.MatchItemService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/lostfound/")
public class MatchItemController {

    @Autowired
    private MatchItemDao matchItemDao;

    @Autowired
    private MatchItemService service;

    @Autowired
    private com.infosys.lostFoundApplication.dao.LostfoundUserRepository users;

    // Returns null when the caller is an admin, otherwise the error response to send back
    private ResponseEntity<String> checkAdmin(HttpSession session) {
        if (session.getAttribute("userId") == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Please log in.");
        }
        if (!"Admin".equals(session.getAttribute("role"))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Admin access required.");
        }
        return null;
    }

    @PostMapping("/match")
    // locked on the service: two clicks at once must not match the same item twice
    public ResponseEntity<String> saveMatchItem(@RequestBody MatchItemDTO request, HttpSession session) {
        ResponseEntity<String> denied = checkAdmin(session);
        if (denied != null) return denied;

        try {
            MatchItem match;
            synchronized (service) {
                match = service.confirmMatch(request.getLostItemId(), request.getFoundItemId());
            }
            service.notifyMatch(match);
            return ResponseEntity.ok("Matched");
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        } catch (MatchItemService.AlreadyMatchedException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(e.getMessage());
        }
    }

    // The logged-in user's own matches. The username comes from the session only,
    // and only the other person's full name is sent, not their username.
    @GetMapping("/match/mine")
    public ResponseEntity<?> getMyMatches(HttpSession session) {
        String userId = (String) session.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Please log in.");
        }

        List<Map<String, Object>> result = matchItemDao.getMatchItemsForUser(userId).stream()
                .map(m -> withHandover(m, userId, Map.of(
                        "lostItemId", m.getMatchItemId().getLostItemId(),
                        "foundItemId", m.getMatchItemId().getFoundItemId(),
                        "itemName", String.valueOf(m.getItemName()),
                        "side", userId.equals(m.getLostUsername()) ? "lost" : "found",
                        "otherName", fullName(userId.equals(m.getLostUsername())
                                ? m.getFoundUsername() : m.getLostUsername()))))
                .toList();
        return ResponseEntity.ok(result);
    }

    @Autowired
    private com.infosys.lostFoundApplication.dao.MatchItemRepository matchRepository;

    // Adds the stage dates, plus the one code this user needs right now
    private Map<String, Object> withHandover(MatchItem m, String userId, Map<String, String> basic) {
        if (m.getDropCode() == null || m.getCollectCode() == null) {
            // no two matches share a code, so a code alone identifies the handover
            java.util.Set<String> used = new java.util.HashSet<>();
            matchRepository.findAll().forEach(other -> {
                used.add(other.getDropCode());
                used.add(other.getCollectCode());
            });
            m.setDropCode(unusedCode(used));
            m.setCollectCode(unusedCode(used));
            matchRepository.save(m);
        }
        Map<String, Object> row = new java.util.HashMap<>(basic);
        row.put("receivedAt", m.getReceivedAt());
        row.put("returnedAt", m.getReturnedAt());
        if (m.getReceivedAt() == null && userId.equals(m.getFoundUsername())) {
            row.put("dropCode", m.getDropCode());
        }
        if (m.getReceivedAt() != null && m.getReturnedAt() == null && userId.equals(m.getLostUsername())) {
            row.put("collectCode", m.getCollectCode());
        }
        return row;
    }

    private static String unusedCode(java.util.Set<String> used) {
        String code = newCode();
        while (!used.add(code)) code = newCode();
        return code;
    }

    private static String newCode() {
        return String.format("%06d", new java.security.SecureRandom().nextInt(1_000_000));
    }

    private String fullName(String username) {
        if (username == null) return "";
        return users.findById(username)
                .map(u -> u.getPersonalName() == null ? "" : u.getPersonalName())
                .orElse("");
    }

    @GetMapping("/match")
    public ResponseEntity<?> getAllMatchItems(HttpSession session) {
        ResponseEntity<String> denied = checkAdmin(session);
        if (denied != null) return denied;

        return ResponseEntity.ok(matchItemDao.getAllMatchItems());
    }
}
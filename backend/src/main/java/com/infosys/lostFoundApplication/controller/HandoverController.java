package com.infosys.lostFoundApplication.controller;

import java.util.Map;
import java.util.concurrent.CompletableFuture;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.infosys.lostFoundApplication.bean.MatchItem;
import com.infosys.lostFoundApplication.bean.MatchItemId;
import com.infosys.lostFoundApplication.dao.LostfoundUserRepository;
import com.infosys.lostFoundApplication.dao.MatchItemRepository;
import com.infosys.lostFoundApplication.service.MailService;

import jakarta.servlet.http.HttpSession;

// Records the two office steps. Each needs the code that only the student can see
@RestController
@RequestMapping("/lostfound")
public class HandoverController {

    @Autowired
    private MatchItemRepository matches;

    @Autowired
    private LostfoundUserRepository users;

    @Autowired
    private MailService mail;

    @PostMapping("/match/{lostId}/{foundId}/received")
    public synchronized ResponseEntity<String> received(@PathVariable String lostId, @PathVariable String foundId,
            @RequestBody Map<String, String> body, HttpSession session) {
        if (!"Admin".equals(session.getAttribute("role"))) return forbidden();
        MatchItem match = matches.findById(new MatchItemId(lostId, foundId)).orElse(null);
        if (match == null) return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Match not found.");
        if (match.getReceivedAt() != null) return conflict("This item was already marked as received.");
        if (!sameCode(match.getDropCode(), body.get("code"))) {
            return ResponseEntity.badRequest().body("Wrong drop-off code. Ask the finder to open My Matches.");
        }
        match.setReceivedAt(System.currentTimeMillis());
        match.setReceivedBy((String) session.getAttribute("userId"));
        matches.save(match);
        email(match.getLostUsername(), "Your item is ready to collect",
                "\"" + match.getItemName() + "\" is at the admin office. Bring your student ID and the"
                        + " collection code shown under My Matches.");
        return ResponseEntity.ok("Marked as received");
    }

    @PostMapping("/match/{lostId}/{foundId}/returned")
    public synchronized ResponseEntity<String> returned(@PathVariable String lostId, @PathVariable String foundId,
            @RequestBody Map<String, String> body, HttpSession session) {
        if (!"Admin".equals(session.getAttribute("role"))) return forbidden();
        MatchItem match = matches.findById(new MatchItemId(lostId, foundId)).orElse(null);
        if (match == null) return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Match not found.");
        if (match.getReceivedAt() == null) return conflict("Mark the item as received first.");
        if (match.getReturnedAt() != null) return conflict("This item was already returned.");
        String note = body.getOrDefault("note", "").trim();
        if (note.isEmpty() || note.length() > 200) {
            return ResponseEntity.badRequest().body("Write what ID you checked (up to 200 characters).");
        }
        if (!sameCode(match.getCollectCode(), body.get("code"))) {
            return ResponseEntity.badRequest().body("Wrong collection code. Ask the owner to open My Matches.");
        }
        match.setReturnedAt(System.currentTimeMillis());
        match.setReturnedBy((String) session.getAttribute("userId"));
        match.setReturnNote(note);
        matches.save(match);
        String text = "\"" + match.getItemName() + "\" has been returned to its owner at the admin office.";
        email(match.getLostUsername(), "Item returned", text);
        email(match.getFoundUsername(), "Item returned", text + " Thank you for your help.");
        return ResponseEntity.ok("Marked as returned");
    }

    // Finds the match waiting on this code, so the admin doesn't have to search
    @GetMapping("/handover/{code}")
    public ResponseEntity<?> find(@PathVariable String code, HttpSession session) {
        if (!"Admin".equals(session.getAttribute("role"))) return forbidden();
        for (MatchItem m : matches.findAll()) {
            boolean dropOff = m.getReceivedAt() == null && sameCode(m.getDropCode(), code);
            boolean collect = m.getReceivedAt() != null && m.getReturnedAt() == null
                    && sameCode(m.getCollectCode(), code);
            if (dropOff || collect) {
                return ResponseEntity.ok(Map.of(
                        "lostItemId", m.getMatchItemId().getLostItemId(),
                        "foundItemId", m.getMatchItemId().getFoundItemId(),
                        "itemName", String.valueOf(m.getItemName()),
                        "username", String.valueOf(dropOff ? m.getFoundUsername() : m.getLostUsername()),
                        "step", dropOff ? "received" : "returned"));
            }
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body("No pending handover has this code.");
    }

    private static boolean sameCode(String expected, String given) {
        return expected != null && given != null && expected.equals(given.trim());
    }

    private static ResponseEntity<String> forbidden() {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Admin access required.");
    }

    private static ResponseEntity<String> conflict(String message) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(message);
    }

    private void email(String username, String subject, String text) {
        if (username == null) return;
        users.findById(username).ifPresent(user -> {
            String to = user.getEmail();
            if (to != null && !to.isBlank()) {
                CompletableFuture.runAsync(() -> mail.send(to, subject, text));
            }
        });
    }
}

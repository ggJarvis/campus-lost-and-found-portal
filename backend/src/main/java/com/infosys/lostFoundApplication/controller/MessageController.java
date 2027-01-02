package com.infosys.lostFoundApplication.controller;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.infosys.lostFoundApplication.bean.MatchItem;
import com.infosys.lostFoundApplication.bean.MatchItemId;
import com.infosys.lostFoundApplication.bean.Message;
import com.infosys.lostFoundApplication.dao.MatchItemRepository;
import com.infosys.lostFoundApplication.dao.MessageRepository;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/lostfound/messages")
public class MessageController {

    private static final int MAX_LENGTH = 500;

    @Autowired
    private MessageRepository messages;
    @Autowired
    private MatchItemRepository matches;
    @Autowired
    private com.infosys.lostFoundApplication.dao.UserPhotoRepository photos;

    // History of the campus-wide chat
    @GetMapping("/general")
    public ResponseEntity<?> general(HttpSession session) {
        if (session.getAttribute("userId") == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Please log in.");
        }
        return ResponseEntity.ok(latest(Message.GENERAL).stream()
                .map(m -> Map.of("sender", m.getSender(), "content", m.getContent(), "time", m.getSentAt()))
                .toList());
    }

    // Private chat of one match: only its owner and finder. Other usernames are not sent
    // The other person's profile photo, only for the two people in this match
    @GetMapping("/{lostId}/{foundId}/photo")
    public ResponseEntity<byte[]> photo(@PathVariable String lostId, @PathVariable String foundId,
            HttpSession session) {
        String user = (String) session.getAttribute("userId");
        MatchItem match = matches.findById(new MatchItemId(lostId, foundId)).orElse(null);
        if (user == null || match == null
                || !(user.equals(match.getLostUsername()) || user.equals(match.getFoundUsername()))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        String other = user.equals(match.getLostUsername()) ? match.getFoundUsername() : match.getLostUsername();
        if (other == null) return ResponseEntity.notFound().build();
        return photos.findById(other)
                .map(p -> ResponseEntity.ok()
                        .contentType(MediaType.IMAGE_JPEG)
                        .cacheControl(CacheControl.noStore())
                        .body(p.getData()))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{lostId}/{foundId}")
    public ResponseEntity<?> thread(@PathVariable String lostId, @PathVariable String foundId, HttpSession session) {
        String user = (String) session.getAttribute("userId");
        if (!isParticipant(user, lostId, foundId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("This conversation is not yours.");
        }
        return ResponseEntity.ok(latest(lostId + ":" + foundId).stream()
                .map(m -> Map.of("id", m.getId(), "mine", user.equals(m.getSender()),
                        "content", m.getContent(), "time", m.getSentAt()))
                .toList());
    }

    @PostMapping("/{lostId}/{foundId}")
    public ResponseEntity<String> send(@PathVariable String lostId, @PathVariable String foundId,
            @RequestBody Map<String, String> body, HttpSession session) {
        String user = (String) session.getAttribute("userId");
        if (!isParticipant(user, lostId, foundId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("This conversation is not yours.");
        }
        String content = body.get("content") == null ? "" : body.get("content").trim();
        if (content.isEmpty() || content.length() > MAX_LENGTH) {
            return ResponseEntity.badRequest().body("Write a message of up to 500 characters.");
        }
        messages.save(new Message(lostId + ":" + foundId, user, content));
        return ResponseEntity.ok("Sent");
    }

    private boolean isParticipant(String user, String lostId, String foundId) {
        if (user == null) return false;
        MatchItem match = matches.findById(new MatchItemId(lostId, foundId)).orElse(null);
        return match != null
                && (user.equals(match.getLostUsername()) || user.equals(match.getFoundUsername()));
    }

    private List<Message> latest(String room) {
        List<Message> list = new ArrayList<>(messages.findTop200ByRoomOrderByIdDesc(room));
        Collections.reverse(list);
        return list;
    }
}

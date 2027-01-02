package com.infosys.lostFoundApplication.controller;

import com.infosys.lostFoundApplication.bean.Message;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseBody;

import com.infosys.lostFoundApplication.bean.ChatMessage;

import jakarta.servlet.http.HttpSession;

@Controller
@RequestMapping("/lostfound")
public class ChatController {

    private static final int MAX_LENGTH = 500;

    @Autowired
    private SimpMessagingTemplate messageTemplate;

    @Autowired
    private com.infosys.lostFoundApplication.dao.MessageRepository history;

    private final Set<String> onlineUsers =
            Collections.synchronizedSet(new HashSet<>());

    private final Map<String, String> sessionIdToUser =
            Collections.synchronizedMap(new HashMap<>());

    // REST endpoint (HTTP): logged-in users only
    @GetMapping("/users")
    @ResponseBody
    public ResponseEntity<?> getOnlineUsers(HttpSession session) {
        if (session.getAttribute("userId") == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Please log in.");
        }
        return ResponseEntity.ok(snapshotUsers());
    }

    // WebSocket: user registration (the name comes from the login session, not the message)
    @MessageMapping("/register")
    public void register(StompHeaderAccessor headerAccessor) {
        String username = currentUser(headerAccessor);
        if (username == null) return;

        onlineUsers.add(username);
        sessionIdToUser.put(headerAccessor.getSessionId(), username);
        broadcastUserList();
    }

    // WebSocket: send message (the sender is stamped by the server)
    @MessageMapping("/sendMessage")
    public void sendMessage(ChatMessage message, StompHeaderAccessor headerAccessor) {
        String username = currentUser(headerAccessor);
        if (username == null || message == null || message.getContent() == null) return;

        String content = message.getContent().trim();
        if (content.isEmpty()) return;
        if (content.length() > MAX_LENGTH) {
            content = content.substring(0, MAX_LENGTH);
        }

        message.setSender(username);
        message.setContent(content);
        Message saved = new Message(Message.GENERAL, username, content);
        history.save(saved);
        message.setTimestamp(saved.getSentAt());
        messageTemplate.convertAndSend("/topic/messages", message);
    }

    // Remove disconnected user (kept online while another tab of theirs is still open)
    public void removeUser(String sessionId) {
        String username = sessionIdToUser.remove(sessionId);

        if (username != null) {
            if (!sessionIdToUser.containsValue(username)) {
                onlineUsers.remove(username);
            }
            broadcastUserList();
        }
    }

    private String currentUser(StompHeaderAccessor headerAccessor) {
        Map<String, Object> attributes = headerAccessor.getSessionAttributes();
        if (attributes == null) return null;
        Object id = attributes.get("userId");
        return (id instanceof String s && !s.isBlank()) ? s : null;
    }

    private List<String> snapshotUsers() {
        synchronized (onlineUsers) {
            return new ArrayList<>(onlineUsers);
        }
    }

    private void broadcastUserList() {
        messageTemplate.convertAndSend("/topic/users", snapshotUsers());
    }
}
package com.infosys.lostFoundApplication.controller;
//adding comment to check the docker cache fucntionality when pushing the code on Github
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

import com.infosys.lostFoundApplication.bean.ChatMessage;

@Controller
@RequestMapping("/lostfound")
public class ChatController {

    @Autowired
    private SimpMessagingTemplate messageTemplate;

    private final Set<String> onlineUsers =
            Collections.synchronizedSet(new HashSet<>());

    private final Map<String, String> sessionIdToUser =
            Collections.synchronizedMap(new HashMap<>());

    // REST endpoint (HTTP)
    @GetMapping("/users")
    public Set<String> getOnlineUsers() {
        return onlineUsers;
    }

    // WebSocket: user registration
    @MessageMapping("/register")
    public void register(ChatMessage message, StompHeaderAccessor headerAccessor) {
        String sessionId = headerAccessor.getSessionId();
        String username = message.getSender();

        if (username != null && !username.trim().isEmpty()) {
            onlineUsers.add(username);
            sessionIdToUser.put(sessionId, username);
            broadcastUserList();
        }
    }

    // WebSocket: send message
    @MessageMapping("/sendMessage")
    public void sendMessage(ChatMessage message) {
        messageTemplate.convertAndSend("/topic/messages", message);
    }

    // Remove disconnected user
    public void removeUser(String sessionId) {
        String username = sessionIdToUser.get(sessionId);

        if (username != null) {
            onlineUsers.remove(username);
            sessionIdToUser.remove(sessionId);
            broadcastUserList();
        }
    }

    private void broadcastUserList() {
        messageTemplate.convertAndSend("/topic/users", onlineUsers);
    }
}

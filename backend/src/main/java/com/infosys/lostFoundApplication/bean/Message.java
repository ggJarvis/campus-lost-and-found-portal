package com.infosys.lostFoundApplication.bean;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

// A saved chat message. room is "general", or "lostId:foundId" for a private chat
@Entity
@Table(name = "chat_message", indexes = @Index(columnList = "room"))
public class Message {

    public static final String GENERAL = "general";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String room;
    private String sender;
    @Column(length = 500)
    private String content;
    private long sentAt;

    public Message() {
    }

    public Message(String room, String sender, String content) {
        this.room = room;
        this.sender = sender;
        this.content = content;
        this.sentAt = System.currentTimeMillis();
    }

    public Long getId() { return id; }
    public String getSender() { return sender; }
    public String getContent() { return content; }
    public long getSentAt() { return sentAt; }
}

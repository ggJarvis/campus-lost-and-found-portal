package com.infosys.lostFoundApplication.dao;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.infosys.lostFoundApplication.bean.Message;

public interface MessageRepository extends JpaRepository<Message, Long> {
    boolean existsBySender(String sender);

    // newest first; callers reverse it for display
    List<Message> findTop200ByRoomOrderByIdDesc(String room);
}

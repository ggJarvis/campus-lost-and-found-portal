package com.infosys.lostFoundApplication.dao;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.infosys.lostFoundApplication.bean.MatchItem;
import com.infosys.lostFoundApplication.bean.MatchItemId;

public interface MatchItemRepository extends JpaRepository<MatchItem, MatchItemId> {

    List<MatchItem> findByLostUsernameOrFoundUsername(String lostUsername, String foundUsername);



    boolean existsByLostUsernameOrFoundUsername(String lostUsername, String foundUsername);
}
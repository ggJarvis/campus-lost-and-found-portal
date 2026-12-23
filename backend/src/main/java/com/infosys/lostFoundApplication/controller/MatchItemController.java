package com.infosys.lostFoundApplication.controller;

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
    public ResponseEntity<String> saveMatchItem(@RequestBody MatchItemDTO matchItemDTO, HttpSession session) {
        ResponseEntity<String> denied = checkAdmin(session);
        if (denied != null) return denied;

        service.updateLostFoundItems(matchItemDTO);
        MatchItem matchItem = new MatchItem(matchItemDTO);
        matchItemDao.saveMatchItem(matchItem);
        return ResponseEntity.ok("Matched");
    }

    @GetMapping("/match")
    public ResponseEntity<?> getAllMatchItems(HttpSession session) {
        ResponseEntity<String> denied = checkAdmin(session);
        if (denied != null) return denied;

        return ResponseEntity.ok(matchItemDao.getAllMatchItems());
    }
}
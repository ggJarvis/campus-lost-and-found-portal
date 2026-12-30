package com.infosys.lostFoundApplication.controller;

import java.util.NoSuchElementException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.infosys.lostFoundApplication.bean.LostItem;
import com.infosys.lostFoundApplication.dao.LostItemDao;
import com.infosys.lostFoundApplication.service.LostItemService;
import com.infosys.lostFoundApplication.service.LostfoundUserService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/lostfound/")
public class LostItemController {

    @Autowired
    private LostItemDao lostItemDao;

    @Autowired
    private LostfoundUserService service;

    @Autowired
    private LostItemService lostService;

    // Returns null when logged in, otherwise the error response to send back
    private ResponseEntity<String> checkLoggedIn(HttpSession session) {
        if (session.getAttribute("userId") == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Please log in.");
        }
        return null;
    }

    // Returns null when the caller is an admin, otherwise the error response to send back
    private ResponseEntity<String> checkAdmin(HttpSession session) {
        ResponseEntity<String> denied = checkLoggedIn(session);
        if (denied != null) return denied;
        if (!"Admin".equals(session.getAttribute("role"))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Admin access required.");
        }
        return null;
    }

    @PostMapping("/lost")
    public ResponseEntity<String> saveLostItem(@RequestBody LostItem lostItem, HttpSession session) {
        ResponseEntity<String> denied = checkLoggedIn(session);
        if (denied != null) return denied;

        try {
            LostItem saved = lostService.createLostItem(lostItem, (String) session.getAttribute("userId"));
            return ResponseEntity.ok(saved.getLostItemId());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/lost")
    public ResponseEntity<?> getAllLostItems(HttpSession session) {
        ResponseEntity<String> denied = checkAdmin(session);
        if (denied != null) return denied;

        return ResponseEntity.ok(lostItemDao.getAllLostItems());
    }

    @GetMapping("/lost/{id}")
    public ResponseEntity<?> getLostItemById(@PathVariable String id, HttpSession session) {
        ResponseEntity<String> denied = checkLoggedIn(session);
        if (denied != null) return denied;

        LostItem item = lostItemDao.getLostItemById(id);
        boolean admin = "Admin".equals(session.getAttribute("role"));
        boolean owner = item != null && session.getAttribute("userId").equals(item.getUsername());
        if (item != null && !admin && !owner) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("You can only view your own items.");
        }
        return ResponseEntity.ok(item);
    }

    @DeleteMapping("/lost/{id}")
public ResponseEntity<String> deleteLostItemById(@PathVariable String id, HttpSession session) {
    ResponseEntity<String> denied = checkLoggedIn(session);
    if (denied != null) return denied;

    try {
        lostService.deleteLostItem(id,
                (String) session.getAttribute("userId"),
                "Admin".equals(session.getAttribute("role")));
        return ResponseEntity.ok("Deleted");
    } catch (NoSuchElementException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
    } catch (SecurityException e) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(e.getMessage());
    } catch (LostItemService.ItemLockedException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(e.getMessage());
    }
}

@PutMapping("/lost")
public ResponseEntity<?> updateLostItem(@RequestBody LostItem lostItem, HttpSession session) {
    ResponseEntity<String> denied = checkLoggedIn(session);
    if (denied != null) return denied;

    try {
        LostItem saved = lostService.updateLostItem(lostItem.getLostItemId(), lostItem,
                (String) session.getAttribute("userId"),
                "Admin".equals(session.getAttribute("role")));
        return ResponseEntity.ok(saved);
    } catch (NoSuchElementException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
    } catch (IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(e.getMessage());
    } catch (SecurityException e) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(e.getMessage());
    } catch (LostItemService.ItemLockedException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(e.getMessage());
    }
}

    @GetMapping("/lost-id")
    public ResponseEntity<?> generateId(HttpSession session) {
        ResponseEntity<String> denied = checkLoggedIn(session);
        if (denied != null) return denied;

        return ResponseEntity.ok(lostService.generateLostItemId());
    }

    @GetMapping("/lost-user")
    public ResponseEntity<?> getLostItemsByUsername(HttpSession session) {
        ResponseEntity<String> denied = checkLoggedIn(session);
        if (denied != null) return denied;

        String userId = service.getUserId();
        return ResponseEntity.ok(lostItemDao.getLostItemsByUsername(userId));
    }
}
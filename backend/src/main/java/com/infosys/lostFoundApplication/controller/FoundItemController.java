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

import com.infosys.lostFoundApplication.bean.FoundItem;
import com.infosys.lostFoundApplication.bean.LostItem;
import com.infosys.lostFoundApplication.dao.FoundItemDao;
import com.infosys.lostFoundApplication.dao.LostItemDao;
import com.infosys.lostFoundApplication.service.FoundItemService;
import com.infosys.lostFoundApplication.service.LostfoundUserService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/lostfound/")
public class FoundItemController {

    @Autowired
    private FoundItemDao foundItemDao;

    @Autowired
    private LostItemDao lostItemDao;

    @Autowired
    private LostfoundUserService userService;

    @Autowired
    private FoundItemService foundService;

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

    // Save a new found item
    @PostMapping("/found")
    public ResponseEntity<String> saveFoundItem(@RequestBody FoundItem foundItem, HttpSession session) {
        ResponseEntity<String> denied = checkLoggedIn(session);
        if (denied != null) return denied;

        try {
            FoundItem saved = foundService.createFoundItem(foundItem, (String) session.getAttribute("userId"));
            return ResponseEntity.ok(saved.getFoundItemId());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Get all found items
    @GetMapping("/found")
    public ResponseEntity<?> getAllFoundItems(HttpSession session) {
        ResponseEntity<String> denied = checkAdmin(session);
        if (denied != null) return denied;

        return ResponseEntity.ok(foundItemDao.getAllFoundItems());
    }

    @GetMapping("/found/{id}")
    public ResponseEntity<?> getFoundItemById(@PathVariable String id, HttpSession session) {
        ResponseEntity<String> denied = checkLoggedIn(session);
        if (denied != null) return denied;

        FoundItem item = foundItemDao.getFoundItemById(id);
        if (item == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Item not found.");
        }
        boolean admin = "Admin".equals(session.getAttribute("role"));
        boolean owner = session.getAttribute("userId").equals(item.getUsername());
        if (!admin && !owner) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("You can only view your own items.");
        }
        return ResponseEntity.ok(item);
    }

    // Owner or admin, only while the item has not been matched
    @DeleteMapping("/found/{id}")
    public ResponseEntity<String> deleteFoundItemById(@PathVariable String id, HttpSession session) {
        ResponseEntity<String> denied = checkLoggedIn(session);
        if (denied != null) return denied;

        try {
            foundService.deleteFoundItem(id,
                    (String) session.getAttribute("userId"),
                    "Admin".equals(session.getAttribute("role")));
            return ResponseEntity.ok("Deleted");
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(e.getMessage());
        } catch (FoundItemService.ItemLockedException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(e.getMessage());
        }
    }

    // Owner or admin, only while the item has not been matched. Returns the saved item.
    @PutMapping("/found")
    public ResponseEntity<?> updateFoundItem(@RequestBody FoundItem foundItem, HttpSession session) {
        ResponseEntity<String> denied = checkLoggedIn(session);
        if (denied != null) return denied;

        try {
            FoundItem saved = foundService.updateFoundItem(foundItem.getFoundItemId(), foundItem,
                    (String) session.getAttribute("userId"),
                    "Admin".equals(session.getAttribute("role")));
            return ResponseEntity.ok(saved);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(e.getMessage());
        } catch (FoundItemService.ItemLockedException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(e.getMessage());
        }
    }

    @GetMapping("/found-id")
    public ResponseEntity<?> generateId(HttpSession session) {
        ResponseEntity<String> denied = checkLoggedIn(session);
        if (denied != null) return denied;

        return ResponseEntity.ok(foundService.generateFoundItemId());
    }

    @GetMapping("/found-user")
    public ResponseEntity<?> getFoundItemsByUsername(HttpSession session) {
        ResponseEntity<String> denied = checkLoggedIn(session);
        if (denied != null) return denied;

        String userId = userService.getUserId();
        return ResponseEntity.ok(foundItemDao.getFoundItemsByUsername(userId));
    }

    // Smart search: found items that could match a lost item (admin only)
    @GetMapping("/found-id/{id}")
    public ResponseEntity<?> getFoundItemsByLostItem(@PathVariable String id, HttpSession session) {
        ResponseEntity<String> denied = checkAdmin(session);
        if (denied != null) return denied;

        if (!lostItemDao.existsById(id)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Item not found.");
        }
        LostItem lostItem = lostItemDao.getLostItemById(id);
        return ResponseEntity.ok(foundService.collectFoundItems(lostItem));
    }
}
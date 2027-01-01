package com.infosys.lostFoundApplication.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.infosys.lostFoundApplication.bean.FoundItem;
import com.infosys.lostFoundApplication.bean.ItemPhoto;
import com.infosys.lostFoundApplication.bean.LostItem;
import com.infosys.lostFoundApplication.dao.FoundItemRepository;
import com.infosys.lostFoundApplication.dao.ItemPhotoRepository;
import com.infosys.lostFoundApplication.dao.LostItemDao;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/lostfound/photo")
public class ItemPhotoController {

    private static final int MAX_BYTES = 400_000;

    @Autowired
    private ItemPhotoRepository photos;

    @Autowired
    private LostItemDao lostItems;

    @Autowired
    private FoundItemRepository foundItems;

    // null when allowed. Only the owner or an admin; owners can't change resolved items
    private ResponseEntity<String> denied(String itemId, HttpSession session, boolean changing) {
        String userId = (String) session.getAttribute("userId");
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Please log in.");

        String owner;
        boolean resolved;
        if (lostItems.existsById(itemId)) {
            LostItem item = lostItems.getLostItemById(itemId);
            owner = item.getUsername();
            resolved = Boolean.TRUE.equals(item.getStatus());
        } else {
            FoundItem item = foundItems.findById(itemId).orElse(null);
            if (item == null) return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Item not found.");
            owner = item.getUsername();
            resolved = Boolean.TRUE.equals(item.getStatus());
        }

        if ("Admin".equals(session.getAttribute("role"))) return null;
        if (!userId.equals(owner)) return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Not your item.");
        if (changing && resolved) return ResponseEntity.status(HttpStatus.CONFLICT).body("This item is resolved.");
        return null;
    }

    @GetMapping("/{itemId}")
    public ResponseEntity<?> get(@PathVariable String itemId, HttpSession session) {
        ResponseEntity<String> no = denied(itemId, session, false);
        if (no != null) return no;
        return photos.findById(itemId)
                .<ResponseEntity<?>>map(p -> ResponseEntity.ok()
                        .contentType(MediaType.IMAGE_JPEG)
                        .cacheControl(CacheControl.noStore())
                        .body(p.getData()))
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping(value = "/{itemId}", consumes = MediaType.IMAGE_JPEG_VALUE)
    public ResponseEntity<String> put(@PathVariable String itemId, @RequestBody byte[] data, HttpSession session) {
        ResponseEntity<String> no = denied(itemId, session, true);
        if (no != null) return no;
        boolean jpeg = data.length > 3 && data[0] == (byte) 0xFF && data[1] == (byte) 0xD8 && data[2] == (byte) 0xFF;
        if (!jpeg || data.length > MAX_BYTES) {
            return ResponseEntity.badRequest().body("The photo must be a JPEG under 400 KB.");
        }
        photos.save(new ItemPhoto(itemId, data));
        return ResponseEntity.ok("Photo saved");
    }

    @DeleteMapping("/{itemId}")
    public ResponseEntity<String> delete(@PathVariable String itemId, HttpSession session) {
        ResponseEntity<String> no = denied(itemId, session, true);
        if (no != null) return no;
        photos.deleteById(itemId);
        return ResponseEntity.ok("Photo removed");
    }
}

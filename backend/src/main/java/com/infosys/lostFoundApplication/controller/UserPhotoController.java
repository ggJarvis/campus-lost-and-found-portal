package com.infosys.lostFoundApplication.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.infosys.lostFoundApplication.bean.UserPhoto;
import com.infosys.lostFoundApplication.dao.UserPhotoRepository;

import jakarta.servlet.http.HttpSession;

// Each user can only reach their own photo: the username comes from the session
@RestController
@RequestMapping("/lostfound/profile-photo")
public class UserPhotoController {

    @Autowired
    private UserPhotoRepository photos;

    @GetMapping
    public ResponseEntity<byte[]> get(HttpSession session) {
        String userId = (String) session.getAttribute("userId");
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return photos.findById(userId)
                .map(p -> ResponseEntity.ok()
                        .contentType(MediaType.IMAGE_JPEG)
                        .cacheControl(CacheControl.noStore())
                        .body(p.getData()))
                .orElse(ResponseEntity.notFound().build());
    }

    // Admins can view (not change) any user's photo
    @GetMapping("/{username}")
    public ResponseEntity<byte[]> getForAdmin(@PathVariable String username, HttpSession session) {
        if (!"Admin".equals(session.getAttribute("role"))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return photos.findById(username)
                .map(p -> ResponseEntity.ok()
                        .contentType(MediaType.IMAGE_JPEG)
                        .cacheControl(CacheControl.noStore())
                        .body(p.getData()))
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping(consumes = MediaType.IMAGE_JPEG_VALUE)
    public ResponseEntity<String> put(@RequestBody byte[] data, HttpSession session) {
        String userId = (String) session.getAttribute("userId");
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Please log in.");
        if (!UserPhoto.isValid(data)) {
            return ResponseEntity.badRequest().body("The photo must be a JPEG under 200 KB.");
        }
        photos.save(new UserPhoto(userId, data));
        return ResponseEntity.ok("Photo saved");
    }

    @DeleteMapping
    public ResponseEntity<String> delete(HttpSession session) {
        String userId = (String) session.getAttribute("userId");
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Please log in.");
        photos.deleteById(userId);
        return ResponseEntity.ok("Photo removed");
    }
}

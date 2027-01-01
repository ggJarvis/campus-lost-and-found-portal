package com.infosys.lostFoundApplication.controller;

import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.infosys.lostFoundApplication.bean.LostfoundUser;
import com.infosys.lostFoundApplication.service.LostfoundUserService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/lostfound")
public class LoginController {

    @Autowired
    private LostfoundUserService service;

    @Autowired
    private com.infosys.lostFoundApplication.service.MailService mail;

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

    @PostMapping("/login")
    public ResponseEntity<String> login(@RequestBody LostfoundUser user, HttpSession session) {

        String role = service.validateUser(user.getUsername(), user.getPassword());

        if ("INVALID".equals(role)) {
            return ResponseEntity.status(401).body("INVALID");
        }

        session.setAttribute("userId", user.getUsername());
        session.setAttribute("role", role);

        return ResponseEntity.ok(role);
    }

    @Autowired
    private com.infosys.lostFoundApplication.dao.UserPhotoRepository userPhotos;

    // A bad photo never blocks registration; it can be added from the profile later
    private void savePhoto(String username, String dataUrl) {
        String prefix = "data:image/jpeg;base64,";
        if (dataUrl == null || !dataUrl.startsWith(prefix)) return;
        try {
            byte[] data = java.util.Base64.getDecoder().decode(dataUrl.substring(prefix.length()));
            if (com.infosys.lostFoundApplication.bean.UserPhoto.isValid(data)) {
                userPhotos.save(new com.infosys.lostFoundApplication.bean.UserPhoto(username, data));
            }
        } catch (IllegalArgumentException e) {
            // not valid base64: register without a photo
        }
    }

    @PostMapping("/register")
    public ResponseEntity<String> register(@RequestBody LostfoundUser user) {

        if (user.getUsername() == null || user.getUsername().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Username is required.");
        }

        try {
            LostfoundUserService.requireValidPassword(user.getPassword());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }

        if (service.usernameExists(user.getUsername())) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("Username already exists. Please choose another one.");
        }

        user.setRole("Student"); // public sign-ups are always students
        service.save(user);
        savePhoto(user.getUsername(), user.getPhoto());
        return ResponseEntity.ok("Registered");
    }

    @GetMapping("/me")
    public LostfoundUser me() {
        return service.getUser();
    }

    @GetMapping("/user")
    public String user() {
        return service.getUserId();
    }

    @GetMapping("/role")
    public String role() {
        return service.getRole();
    }

    @PostMapping("/logout")
    public void logout(HttpSession session) {
        session.invalidate();
    }

    // Edit own name and email. Only these two fields are read from the request.
    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@RequestBody Map<String, String> body, HttpSession session) {
        ResponseEntity<String> denied = checkLoggedIn(session);
        if (denied != null) return denied;

        try {
            LostfoundUser saved = service.updateProfile(
                    (String) session.getAttribute("userId"),
                    body.get("personalName"),
                    body.get("email"));
            session.setAttribute("user", saved); // keep /me in step with the database

            Map<String, String> result = new HashMap<>();
            result.put("username", saved.getUsername());
            result.put("personalName", saved.getPersonalName());
            result.put("email", saved.getEmail());
            result.put("role", saved.getRole());
            return ResponseEntity.ok(result);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Change own password. The current password must be correct.
    @PutMapping("/password")
    public ResponseEntity<String> changePassword(@RequestBody Map<String, String> body, HttpSession session) {
        ResponseEntity<String> denied = checkLoggedIn(session);
        if (denied != null) return denied;

        try {
            LostfoundUser saved = service.changePassword(
                    (String) session.getAttribute("userId"),
                    body.get("currentPassword"),
                    body.get("newPassword"));
            session.setAttribute("user", saved);
            session.setAttribute("passwordHash", saved.getPassword()); // this device stays signed in
            mail.sendPasswordChanged(saved.getEmail(), saved.getUsername());
            return ResponseEntity.ok("Password changed");
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Student List page (admin only)
    @GetMapping("/student")
    public ResponseEntity<?> getAllStudents(HttpSession session) {
        ResponseEntity<String> denied = checkAdmin(session);
        if (denied != null) return denied;
        return ResponseEntity.ok(service.getAllStudents());
    }

    // Delete button in StudentList.jsx (admin only)
    @DeleteMapping("/login/{username}")
    public ResponseEntity<String> deleteStudent(@PathVariable String username, HttpSession session) {
        ResponseEntity<String> denied = checkAdmin(session);
        if (denied != null) return denied;
        service.deleteUser(username);
        userPhotos.deleteById(username);
        return ResponseEntity.ok("Deleted");
    }
}
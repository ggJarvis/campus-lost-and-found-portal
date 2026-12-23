package com.infosys.lostFoundApplication.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.infosys.lostFoundApplication.bean.LostfoundUser;
import com.infosys.lostFoundApplication.service.LostfoundUserService;
import org.springframework.http.HttpStatus;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/lostfound")
public class LoginController {



    @Autowired
    private LostfoundUserService service;

//    @PostMapping("/login")
//    public String login(@RequestBody LostfoundUser user) {
//        return service.validateUser(user.getUsername(), user.getPassword());
//    }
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


       @PostMapping("/register")
    public ResponseEntity<String> register(@RequestBody LostfoundUser user) {

        if (user.getUsername() == null || user.getUsername().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Username is required.");
        }

        if (service.usernameExists(user.getUsername())) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("Username already exists. Please choose another one.");
        }

        user.setRole("Student"); // public sign-ups are always students
        service.save(user);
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
    
  @GetMapping("/student")
    public ResponseEntity<?> getAllStudents(HttpSession session) {
        ResponseEntity<String> denied = checkAdmin(session);
        if (denied != null) return denied;
        return ResponseEntity.ok(service.getAllStudents());
    }

    @DeleteMapping("/login/{username}")
    public ResponseEntity<String> deleteStudent(@PathVariable String username, HttpSession session) {
        ResponseEntity<String> denied = checkAdmin(session);
        if (denied != null) return denied;
        service.deleteUser(username);
        return ResponseEntity.ok("Deleted");
    }
}

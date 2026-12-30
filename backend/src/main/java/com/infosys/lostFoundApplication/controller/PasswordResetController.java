package com.infosys.lostFoundApplication.controller;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.infosys.lostFoundApplication.service.PasswordResetService;

@RestController
@RequestMapping("/lostfound")
public class PasswordResetController {

    @Autowired
    private PasswordResetService service;

    @PostMapping("/forgot-password")
    public ResponseEntity<String> forgot(@RequestBody Map<String, String> body) {
        service.requestReset(body.get("username"));
        return ResponseEntity.ok("If that account exists, a reset link has been sent to its email address.");
    }

    @PostMapping("/reset-password")
    public ResponseEntity<String> reset(@RequestBody Map<String, String> body) {
        try {
            service.resetPassword(body.get("token"), body.get("newPassword"));
            return ResponseEntity.ok("Password changed. You can sign in now.");
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}

package com.infosys.lostFoundApplication.service;

import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.infosys.lostFoundApplication.bean.LostfoundUser;
import com.infosys.lostFoundApplication.dao.LostfoundUserRepository;

import jakarta.servlet.http.HttpSession;

@Service
public class LostfoundUserService implements UserDetailsService {

    public static final int MIN_PASSWORD = 8;
    public static final int MAX_PASSWORD = 64;
    private static final int MAX_TEXT = 100;
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    @Autowired
    private LostfoundUserRepository repository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private com.infosys.lostFoundApplication.dao.MessageRepository messages;

    @Autowired
    private com.infosys.lostFoundApplication.dao.LostItemRepository lostItems;

    @Autowired
    private com.infosys.lostFoundApplication.dao.FoundItemRepository foundItems;

    @Autowired
    private com.infosys.lostFoundApplication.dao.MatchItemRepository matches;

    @Autowired
    private com.infosys.lostFoundApplication.dao.PasswordResetTokenRepository resetTokens;

    @Autowired
    private HttpSession session;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        LostfoundUser user = repository.findById(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));

        return user;
    }

    // ✅ PROPER LOGIN VALIDATION
    public String validateUser(String username, String password) {

        Optional<LostfoundUser> optional = repository.findById(username);

        if (optional.isEmpty()) return "INVALID";

        LostfoundUser user = optional.get();

        // 🔐 Correct password check
        if (!passwordEncoder.matches(password, user.getPassword())) {
            return "INVALID";
        }

        // 🧠 Store user in session
        session.setAttribute("userId", user.getUsername());
        session.setAttribute("role", user.getRole());
        session.setAttribute("user", user);
        session.setAttribute("passwordHash", user.getPassword());

        return user.getRole();
    }

    public LostfoundUser getUser() {
        return (LostfoundUser) session.getAttribute("user");
    }

    public String getUserId() {
        return (String) session.getAttribute("userId");
    }

    public String getRole() {
        return (String) session.getAttribute("role");
    }

    // A deleted account's reports and matches stay on record under its username,
    // so that name must not be handed to a new person
    public boolean usernameExists(String username) {
        return repository.existsById(username)
                || lostItems.existsByUsername(username)
                || foundItems.existsByUsername(username)
                || matches.existsByLostUsernameOrFoundUsername(username, username)
                || messages.existsBySender(username);
    }

    // Same rule the register form uses
    public static void requireValidPassword(String password) {
        if (password == null || password.trim().isEmpty()
                || password.length() < MIN_PASSWORD || password.length() > MAX_PASSWORD
                || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException(
                    "Password must be " + MIN_PASSWORD + "-" + MAX_PASSWORD + " characters long.");
        }
    }

    public void save(LostfoundUser user) {
        user.setPassword(passwordEncoder.encode(user.getPassword())); // 🔐 encode before saving
        repository.save(user);
    }

    // Updates the name and email of the given account. The username and role never change here.
    public LostfoundUser updateProfile(String username, String personalName, String email) {
        String name = cleanText(personalName, "Full name");
        String mail = cleanText(email, "Email");
        if (!EMAIL.matcher(mail).matches()) {
            throw new IllegalArgumentException("Email format is invalid.");
        }

        LostfoundUser user = repository.findById(username)
                .orElseThrow(() -> new IllegalArgumentException("Account not found."));
        user.setPersonalName(name);
        user.setEmail(mail);
        return repository.save(user);
    }

    // Changes the password after checking the current one.
    public LostfoundUser changePassword(String username, String currentPassword, String newPassword) {
        if (currentPassword == null || currentPassword.isEmpty()) {
            throw new IllegalArgumentException("Current password is required.");
        }
        requireValidPassword(newPassword);

        LostfoundUser user = repository.findById(username)
                .orElseThrow(() -> new IllegalArgumentException("Account not found."));

        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect.");
        }
        if (currentPassword.equals(newPassword)) {
            throw new IllegalArgumentException("New password must be different from the current one.");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        return repository.save(user);
    }

    public void deleteUser(String id) {
        repository.deleteById(id);
        resetTokens.findById(id).ifPresent(resetTokens::delete); // an old reset link must not outlive the account
    }

    // 🟢🟢🟢 Student List page: students only
    public List<LostfoundUser> getAllStudents() {
        return repository.getAllStudents();
    }

    private static String cleanText(String value, String label) {
        String text = value == null ? "" : value.trim();
        if (text.isEmpty()) {
            throw new IllegalArgumentException(label + " is required.");
        }
        if (text.length() > MAX_TEXT) {
            throw new IllegalArgumentException(label + " is too long.");
        }
        return text;
    }
}
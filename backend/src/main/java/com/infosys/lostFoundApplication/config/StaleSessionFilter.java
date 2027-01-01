package com.infosys.lostFoundApplication.config;

import java.io.IOException;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.infosys.lostFoundApplication.bean.LostfoundUser;
import com.infosys.lostFoundApplication.dao.LostfoundUserRepository;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

// Ends a session if the account's password changed after that session logged in
@Component
public class StaleSessionFilter extends OncePerRequestFilter {

    // These must keep working even when the old session has just been ended
    private static final Set<String> PUBLIC_PATHS = Set.of(
            "/lostfound/login", "/lostfound/register", "/lostfound/logout",
            "/lostfound/forgot-password", "/lostfound/reset-password");

    @Autowired
    private LostfoundUserRepository users;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        HttpSession session = request.getSession(false);
        if (session != null && session.getAttribute("userId") instanceof String userId) {
            LostfoundUser user = users.findById(userId).orElse(null);
            if (user == null || !user.getPassword().equals(session.getAttribute("passwordHash"))) {
                session.invalidate();
                if (!PUBLIC_PATHS.contains(request.getServletPath())) {
                    response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Please log in.");
                    return;
                }
            }
        }
        chain.doFilter(request, response);
    }
}

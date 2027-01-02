package com.infosys.lostFoundApplication.service;

import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

// Sends email through Brevo's HTTPS API (Render's free plan blocks SMTP)
@Service
public class MailService {

    private static final Logger log = LoggerFactory.getLogger(MailService.class);

    @Value("${BREVO_API_KEY:}")
    private String apiKey;

    @Value("${MAIL_SENDER:}")
    private String sender;

    private final RestClient client;

    public MailService() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(10_000);
        factory.setReadTimeout(10_000);
        this.client = RestClient.builder().requestFactory(factory).build();
    }

    public boolean isConfigured() {
        return !apiKey.isBlank() && !sender.isBlank();
    }

    // Sent in the background so a slow mail server doesn't delay the reply
    public void sendPasswordChanged(String to, String username) {
        if (to == null || to.isBlank()) return;
        CompletableFuture.runAsync(() -> send(to, "Your Lost & Found password was changed",
                "Hello,\n\nThe password for your account \"" + username + "\" was just changed."
                        + "\n\nIf this wasn't you, use \"Forgot password?\" on the sign-in page"
                        + " to set a new one, and tell an admin."));
    }

    public void sendMatched(String to, String itemName) {
        if (to == null || to.isBlank()) return;
        CompletableFuture.runAsync(() -> send(to, "Your Lost & Found item has been matched",
                "Hello,\n\nThe item \"" + itemName + "\" has been matched."
                        + "\n\nSign in and open \"Matches & messages\" to arrange the handover."));
    }

    public void send(String to, String subject, String text) {
        if (!isConfigured()) {
            log.warn("Email not sent: BREVO_API_KEY or MAIL_SENDER is missing");
            return;
        }
        try {
            client.post()
                    .uri("https://api.brevo.com/v3/smtp/email")
                    .header("api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "sender", Map.of("email", sender, "name", "Campus Lost & Found"),
                            "to", List.of(Map.of("email", to)),
                            "subject", subject,
                            "textContent", text))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception e) {
            log.error("Email could not be sent: {}", e.getMessage());
        }
    }
}

package com.example.api_gateway.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Date;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final SecretKey key;
    private final long expirationMinutes;
    private final String adminUsername;
    private final String adminPassword;
    private final String userUsername;
    private final String userPassword;
    private final SecurityAuditService audit;

    public AuthController(
            @Value("${security.jwt.secret}") String secret,
            @Value("${security.jwt.expiration-minutes:60}") long expirationMinutes,
            @Value("${security.users.admin.username}") String adminUsername,
            @Value("${security.users.admin.password}") String adminPassword,
            @Value("${security.users.user.username}") String userUsername,
            @Value("${security.users.user.password}") String userPassword,
            SecurityAuditService audit) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMinutes = expirationMinutes;
        this.adminUsername = adminUsername;
        this.adminPassword = adminPassword;
        this.userUsername = userUsername;
        this.userPassword = userPassword;
        this.audit = audit;
    }

    @PostMapping("/login")
    public Mono<ResponseEntity<Map<String, Object>>> login(
            @RequestBody Mono<Map<String, String>> body,
            ServerHttpRequest request) {
        return body.defaultIfEmpty(Map.of()).map(credentials -> {
            String username = credentials.get("username");
            username = username == null ? "" : username.trim();
            String password = credentials.get("password");
            password = password == null ? "" : password;
            String role = null;
            if (adminUsername.equals(username) && secureEquals(password, adminPassword)) {
                role = "ADMINISTRADOR";
            } else if (userUsername.equals(username) && secureEquals(password, userPassword)) {
                role = "USUARIO";
            }

            if (role == null) {
                audit.authenticationFailed(username, clientIp(request));
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("mensaje", "Credenciales inválidas"));
            }
            audit.authenticationSucceeded(username, role, clientIp(request));

            Instant now = Instant.now();
            String token = Jwts.builder()
                    .subject(username)
                    .claim("role", role)
                    .issuedAt(Date.from(now))
                    .expiration(Date.from(now.plusSeconds(expirationMinutes * 60)))
                    .signWith(key)
                    .compact();
            return ResponseEntity.ok(Map.<String, Object>of(
                    "token", token,
                    "username", username,
                    "role", role));
        });
    }

    private boolean secureEquals(String provided, String configured) {
        return MessageDigest.isEqual(
                provided.getBytes(StandardCharsets.UTF_8),
                configured.getBytes(StandardCharsets.UTF_8));
    }

    private String clientIp(ServerHttpRequest request) {
        String forwardedFor = request.getHeaders().getFirst("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            return forwardedFor.split(",")[0].trim();
        }
        return request.getRemoteAddress() == null
                ? "unknown"
                : request.getRemoteAddress().getAddress().getHostAddress();
    }
}

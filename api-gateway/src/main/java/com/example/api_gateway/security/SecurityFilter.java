package com.example.api_gateway.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jws;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class SecurityFilter implements GlobalFilter, Ordered {
    private final SecretKey key;
    private final SecurityAuditService audit;
    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    public SecurityFilter(
            @Value("${security.jwt.secret}") String secret,
            SecurityAuditService audit) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.audit = audit;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String path = exchange.getRequest().getURI().getPath();
        String method = exchange.getRequest().getMethod().name();
        String ip = clientIp(exchange);

        if (!rateAllowed(ip)) {
            audit.rateLimited(method, path, ip);
            return reject(exchange, HttpStatus.TOO_MANY_REQUESTS, "Demasiadas solicitudes");
        }

        if (path.equals("/api/auth/login")) {
            return chain.filter(exchange);
        }

        if (!path.startsWith("/api/")) {
            return chain.filter(exchange);
        }

        String authorization = exchange.getRequest().getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            audit.invalidToken(method, path, ip);
            return reject(exchange, HttpStatus.UNAUTHORIZED, "Token requerido");
        }

        String username;
        String role;
        try {
            Jws<Claims> parsed = Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(authorization.substring(7));
            username = parsed.getPayload().getSubject();
            role = parsed.getPayload().get("role", String.class);
            if (!"ADMINISTRADOR".equals(role) && !"USUARIO".equals(role)) {
                audit.invalidToken(method, path, ip);
                return reject(exchange, HttpStatus.UNAUTHORIZED, "Token inválido");
            }
        } catch (JwtException | IllegalArgumentException exception) {
            audit.invalidToken(method, path, ip);
            return reject(exchange, HttpStatus.UNAUTHORIZED, "Token inválido");
        }

        boolean write = method.equals("POST") || method.equals("PUT")
                || method.equals("PATCH") || method.equals("DELETE");
        if (write && !"ADMINISTRADOR".equals(role)) {
            audit.accessDenied(username, role, method, path, ip);
            return reject(exchange, HttpStatus.FORBIDDEN, "Permiso insuficiente");
        }

        return chain.filter(exchange);
    }

    private String clientIp(ServerWebExchange exchange) {
        String forwardedFor = exchange.getRequest().getHeaders().getFirst("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            return forwardedFor.split(",")[0].trim();
        }
        return exchange.getRequest().getRemoteAddress() == null
                ? "unknown"
                : exchange.getRequest().getRemoteAddress().getAddress().getHostAddress();
    }

    private boolean rateAllowed(String ip) {
        long now = Instant.now().getEpochSecond();
        Window window = windows.compute(ip, (ignored, current) -> {
            if (current == null || now - current.start >= 60) {
                return new Window(now, 1);
            }
            current.count++;
            return current;
        });
        return window.count <= 30;
    }

    private Mono<Void> reject(ServerWebExchange exchange, HttpStatus status, String message) {
        exchange.getResponse().setStatusCode(status);
        exchange.getResponse().getHeaders().setContentType(org.springframework.http.MediaType.APPLICATION_JSON);
        byte[] body = ("{\"mensaje\":\"" + message + "\"}").getBytes(StandardCharsets.UTF_8);
        return exchange.getResponse().writeWith(Mono.just(
                exchange.getResponse().bufferFactory().wrap(body)));
    }

    private static class Window {
        private final long start;
        private int count;

        private Window(long start, int count) {
            this.start = start;
            this.count = count;
        }
    }

    @Override
    public int getOrder() {
        return -100;
    }
}

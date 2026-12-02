package com.example.api_gateway.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component
public class SecurityAuditService {
    private static final Logger logger = LoggerFactory.getLogger("SECURITY_AUDIT");

    public void authenticationSucceeded(String username, String role, String ip) {
        logger.info("event=authentication_success username={} role={} ip={}",
                safe(username), safe(role), safe(ip));
    }

    public void authenticationFailed(String username, String ip) {
        logger.warn("event=authentication_failure username={} ip={}",
                safe(username), safe(ip));
    }

    public void accessDenied(String username, String role, String method, String path, String ip) {
        logger.warn("event=authorization_denied username={} role={} method={} path={} ip={}",
                safe(username), safe(role), safe(method), safe(path), safe(ip));
    }

    public void invalidToken(String method, String path, String ip) {
        logger.warn("event=invalid_token method={} path={} ip={}",
                safe(method), safe(path), safe(ip));
    }

    public void rateLimited(String method, String path, String ip) {
        logger.warn("event=rate_limit_exceeded method={} path={} ip={}",
                safe(method), safe(path), safe(ip));
    }

    private String safe(String value) {
        if (value == null) {
            return "unknown";
        }
        String cleaned = value.replaceAll("[\\r\\n\\t]", "_");
        return cleaned.length() > 128 ? cleaned.substring(0, 128) : cleaned;
    }
}

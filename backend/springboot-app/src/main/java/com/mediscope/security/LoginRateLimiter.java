package com.mediscope.security;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class LoginRateLimiter {
    private static final int MAX_ATTEMPTS = 10;
    private static final Duration WINDOW = Duration.ofMinutes(5);

    private final StringRedisTemplate redisTemplate;
    private final Map<String, WindowCounter> localFallback = new ConcurrentHashMap<>();

    public LoginRateLimiter(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    public boolean isAllowed(String key) {
        String redisKey = "mediscope:ratelimit:auth:" + key;
        try {
            Long count = redisTemplate.opsForValue().increment(redisKey);
            if (count != null && count == 1L) {
                redisTemplate.expire(redisKey, WINDOW);
            }
            return count == null || count <= MAX_ATTEMPTS;
        } catch (Exception ex) {
            // Bounded in-memory fallback if Redis is temporarily unavailable during local unit testing
            WindowCounter counter = localFallback.compute(key, (k, existing) -> {
                Instant now = Instant.now();
                if (existing == null || existing.expiresAt.isBefore(now)) {
                    return new WindowCounter(new AtomicInteger(1), now.plus(WINDOW));
                }
                existing.count.incrementAndGet();
                return existing;
            });
            return counter.count.get() <= MAX_ATTEMPTS;
        }
    }

    public void reset(String key) {
        try {
            redisTemplate.delete("mediscope:ratelimit:auth:" + key);
        } catch (Exception ignored) {
            localFallback.remove(key);
        }
    }

    private record WindowCounter(AtomicInteger count, Instant expiresAt) {}
}

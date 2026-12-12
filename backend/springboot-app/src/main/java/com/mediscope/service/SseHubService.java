package com.mediscope.service;

import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
public class SseHubService {
    private final Map<String, List<SseEmitter>> emitters = new ConcurrentHashMap<>();

    public SseEmitter subscribe(String investigationId) {
        SseEmitter emitter = new SseEmitter(30 * 60 * 1000L);
        emitters.computeIfAbsent(investigationId, k -> new CopyOnWriteArrayList<>()).add(emitter);

        emitter.onCompletion(() -> remove(investigationId, emitter));
        emitter.onTimeout(() -> remove(investigationId, emitter));
        emitter.onError(e -> remove(investigationId, emitter));
        return emitter;
    }

    public void publish(String investigationId, String eventName, Object payload) {
        List<SseEmitter> list = emitters.get(investigationId);
        if (list == null || list.isEmpty()) return;

        for (SseEmitter emitter : list) {
            try {
                emitter.send(SseEmitter.event().name(eventName).data(payload));
            } catch (IOException ex) {
                remove(investigationId, emitter);
            }
        }
    }

    private void remove(String investigationId, SseEmitter emitter) {
        List<SseEmitter> list = emitters.get(investigationId);
        if (list != null) {
            list.remove(emitter);
            if (list.isEmpty()) {
                emitters.remove(investigationId);
            }
        }
    }
}

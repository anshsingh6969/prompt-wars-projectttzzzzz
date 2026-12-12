package com.mediscope.service;

import com.mediscope.config.AppProperties;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

@Service
public class AiEngineClient {
    private final AppProperties appProperties;
    private final RestTemplate restTemplate;

    public AiEngineClient(AppProperties appProperties) {
        this.appProperties = appProperties;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5000);
        factory.setReadTimeout(30000);
        this.restTemplate = new RestTemplate(factory);
    }

    private HttpHeaders internalHeaders() {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("X-Internal-Secret", appProperties.getInternalServiceSecret());
        return headers;
    }

    public Map<String, Object> dispatchResearch(Map<String, Object> payload) {
        String url = appProperties.getInternalServiceUrl() + "/internal/v1/research/dispatch";
        ResponseEntity<Map<String, Object>> resp = restTemplate.exchange(
                url,
                HttpMethod.POST,
                new HttpEntity<>(payload, internalHeaders()),
                new ParameterizedTypeReference<>() {}
        );
        return resp.getBody();
    }

    public void cancelResearch(String investigationId, String taskId) {
        String url = appProperties.getInternalServiceUrl() + "/internal/v1/research/cancel";
        restTemplate.exchange(
                url,
                HttpMethod.POST,
                new HttpEntity<>(Map.of("investigation_id", investigationId, "task_id", taskId != null ? taskId : ""), internalHeaders()),
                Void.class
        );
    }

    public Map<String, Object> askFollowUp(Map<String, Object> payload) {
        String url = appProperties.getInternalServiceUrl() + "/internal/v1/conversation/ask";
        ResponseEntity<Map<String, Object>> resp = restTemplate.exchange(
                url,
                HttpMethod.POST,
                new HttpEntity<>(payload, internalHeaders()),
                new ParameterizedTypeReference<>() {}
        );
        return resp.getBody();
    }

    public byte[] generatePdf(Map<String, Object> reportPayload) {
        String url = appProperties.getInternalServiceUrl() + "/internal/v1/reports/pdf";
        ResponseEntity<byte[]> resp = restTemplate.exchange(
                url,
                HttpMethod.POST,
                new HttpEntity<>(reportPayload, internalHeaders()),
                byte[].class
        );
        return resp.getBody();
    }

    public Map<String, Object> getTelemetry() {
        String url = appProperties.getInternalServiceUrl() + "/internal/v1/telemetry";
        ResponseEntity<Map<String, Object>> resp = restTemplate.exchange(
                url,
                HttpMethod.GET,
                new HttpEntity<>(internalHeaders()),
                new ParameterizedTypeReference<>() {}
        );
        return resp.getBody();
    }
}

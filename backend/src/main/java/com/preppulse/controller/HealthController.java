package com.preppulse.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
@Tag(name = "Health", description = "Service health check")
public class HealthController {

    @GetMapping
    @Operation(summary = "Check backend service health")
    public Map<String, Object> health() {
        return Map.of(
                "status", "UP",
                "service", "PrepPulse Backend (CS385FZ Group 19)",
                "timestamp", Instant.now().toString()
        );
    }
}

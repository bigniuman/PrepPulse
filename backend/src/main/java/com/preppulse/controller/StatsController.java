package com.preppulse.controller;

import com.preppulse.dto.stats.UserStatsResponse;
import com.preppulse.security.UserPrincipal;
import com.preppulse.service.StatsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stats")
@Tag(name = "Progress Statistics", description = "Aggregated rubric performance and practice counts")
public class StatsController {

    private final StatsService statsService;

    public StatsController(StatsService statsService) {
        this.statsService = statsService;
    }

    @GetMapping("/me")
    @Operation(summary = "Get aggregated practice statistics and 4-dimension averages for the current user")
    public ResponseEntity<UserStatsResponse> myStats(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(statsService.getUserStats(principal.getId()));
    }
}

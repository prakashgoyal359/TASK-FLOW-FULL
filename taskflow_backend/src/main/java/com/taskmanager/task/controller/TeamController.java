package com.taskmanager.task.controller;

import com.taskmanager.task.dto.TeamCreateRequest;
import com.taskmanager.task.dto.TeamResponse;
import com.taskmanager.task.service.TeamService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController @RequestMapping("/api/teams")
@CrossOrigin
public class TeamController {

    private final TeamService service;
    public TeamController(TeamService service) { this.service = service; }

    @PostMapping
    public ResponseEntity<TeamResponse> create(@RequestBody TeamCreateRequest req) {
        return ResponseEntity.ok(service.createTeam(req));
    }

    @GetMapping
    public List<TeamResponse> listMyTeams() {
    	System.out.println("gfbnx");
        return service.getMyTeams();
    }

    @GetMapping("/{id}")
    public TeamResponse get(@PathVariable Long id) {
        return service.getTeam(id);
    }

    @PostMapping("/{id}/members")
    public ResponseEntity<Void> addMember(@PathVariable Long id, @RequestParam Long userId) {
        service.addMember(id, userId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}/members/{userId}")
    public ResponseEntity<Void> removeMember(@PathVariable Long id, @PathVariable Long userId) {
        service.removeMember(id, userId);
        return ResponseEntity.noContent().build();
    }
}
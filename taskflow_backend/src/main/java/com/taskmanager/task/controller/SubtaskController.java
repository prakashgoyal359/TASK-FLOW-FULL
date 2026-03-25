package com.taskmanager.task.controller;

import com.taskmanager.task.dto.*;
import com.taskmanager.task.service.SubtaskService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@CrossOrigin
public class SubtaskController {

    private final SubtaskService service;

    public SubtaskController(SubtaskService service) {
        this.service = service;
    }

    @GetMapping("/api/tasks/{taskId}/subtasks")
    public List<SubtaskResponse> list(@PathVariable Long taskId, Principal principal) {
        return service.list(taskId, principal.getName());
    }

    @PostMapping("/api/tasks/{taskId}/subtasks")
    @ResponseStatus(HttpStatus.CREATED)
    public SubtaskResponse create(@PathVariable Long taskId,
                                  @RequestBody SubtaskRequest req,
                                  Principal principal) {
        return service.create(taskId, principal.getName(), req);
    }

    @PatchMapping("/api/subtasks/{id}/toggle")
    public SubtaskResponse toggle(@PathVariable Long id, Principal principal) {
        return service.toggle(id, principal.getName());
    }

    @PutMapping("/api/subtasks/{id}")
    public SubtaskResponse update(@PathVariable Long id,
                                  @RequestBody SubtaskUpdateRequest req,
                                  Principal principal) {
        return service.update(id, principal.getName(), req);
    }

    @DeleteMapping("/api/subtasks/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, Principal principal) {
        service.delete(id, principal.getName());
    }

    @GetMapping("/api/tasks/{taskId}/subtasks/summary")
    public SubtaskSummary summary(@PathVariable Long taskId, Principal principal) {
        return service.summary(taskId, principal.getName());
    }
}
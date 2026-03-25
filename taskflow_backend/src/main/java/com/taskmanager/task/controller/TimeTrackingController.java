package com.taskmanager.task.controller;

import com.taskmanager.task.dto.TimeLogRequest;
import com.taskmanager.task.dto.TimeLogResponse;
import com.taskmanager.task.dto.TimerState;
import com.taskmanager.task.service.TimeTrackingService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@CrossOrigin
public class TimeTrackingController {

    private final TimeTrackingService svc;

    public TimeTrackingController(TimeTrackingService svc) {
        this.svc = svc;
    }

    // Timer state (for refresh/resume)
    @GetMapping("/api/tasks/{taskId}/timer")
    public TimerState state(@PathVariable Long taskId, Principal p) {
        return svc.getTimerState(taskId, p.getName());
    }

    @PostMapping("/api/tasks/{taskId}/timer/start")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void start(@PathVariable Long taskId, Principal p) {
        svc.start(taskId, p.getName());
    }

    @PostMapping("/api/tasks/{taskId}/timer/stop")
    public TimeLogResponse stop(@PathVariable Long taskId, Principal p) {
        return svc.stop(taskId, p.getName());
    }

    // Manual log
    @PostMapping("/api/tasks/{taskId}/time-logs")
    @ResponseStatus(HttpStatus.CREATED)
    public TimeLogResponse manual(@PathVariable Long taskId,
                                  @RequestBody TimeLogRequest req,
                                  Principal p) {
        return svc.manual(taskId, p.getName(), req);
    }

    @GetMapping("/api/tasks/{taskId}/time-logs")
    public List<TimeLogResponse> list(@PathVariable Long taskId, Principal p) {
        return svc.list(taskId, p.getName());
    }

    @GetMapping("/api/tasks/{taskId}/time-logs/total")
    public Map<String,Integer> total(@PathVariable Long taskId, Principal p) {
        return Map.of("totalMinutes", svc.total(taskId, p.getName()));
    }

    @DeleteMapping("/api/time-logs/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, Principal p) {
        svc.delete(id, p.getName());
    }
}
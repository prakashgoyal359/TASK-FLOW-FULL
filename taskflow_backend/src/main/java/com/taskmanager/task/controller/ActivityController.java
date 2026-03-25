package com.taskmanager.task.controller;

import com.taskmanager.task.dto.ActivityResponse;
import com.taskmanager.task.service.ActivityService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/activities")
@CrossOrigin
public class ActivityController {

    private final ActivityService activityService;
    public ActivityController(ActivityService activityService) {
        this.activityService = activityService;
    }

    @GetMapping
    public List<ActivityResponse> latest(@RequestParam(defaultValue = "20") int limit) {
        return activityService.latest(limit);
    }
}
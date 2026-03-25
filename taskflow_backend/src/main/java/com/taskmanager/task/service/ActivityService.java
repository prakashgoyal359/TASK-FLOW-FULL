package com.taskmanager.task.service;

import com.taskmanager.task.dto.ActivityResponse;
import com.taskmanager.task.model.ActivityLog;
import com.taskmanager.task.model.ActivityType;
import com.taskmanager.task.repository.ActivityLogRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ActivityService {

    private final ActivityLogRepository repo;

    public ActivityService(ActivityLogRepository repo) {
        this.repo = repo;
    }

    public void log(ActivityType type, String actor, Long taskId, String taskTitle, String message) {
        ActivityLog a = new ActivityLog();
        a.setType(type);
        a.setActor(actor);
        a.setTaskId(taskId);
        a.setTaskTitle(taskTitle);
        a.setMessage(message);
        repo.save(a);
    }

    public List<ActivityResponse> latest(int limit) {
        return repo.findAllByOrderByCreatedAtDesc(PageRequest.of(0, Math.max(1, limit)))
                   .stream().map(ActivityResponse::from).toList();
    }
}
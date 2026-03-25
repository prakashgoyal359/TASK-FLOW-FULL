package com.taskmanager.task.dto;

import com.taskmanager.task.model.ActivityLog;
import com.taskmanager.task.model.ActivityType;

import java.time.Instant;

public record ActivityResponse(
        Long id,
        ActivityType type,
        String message,
        String actor,
        Long taskId,
        String taskTitle,
        Instant createdAt
) {
    public static ActivityResponse from(ActivityLog a) {
        return new ActivityResponse(
                a.getId(), a.getType(), a.getMessage(), a.getActor(),
                a.getTaskId(), a.getTaskTitle(), a.getCreatedAt()
        );
    }
}
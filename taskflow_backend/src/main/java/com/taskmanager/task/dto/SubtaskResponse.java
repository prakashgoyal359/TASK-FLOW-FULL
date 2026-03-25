package com.taskmanager.task.dto;

import java.time.Instant;

public class SubtaskResponse {
    public Long id;
    public Long taskId;
    public String title;
    public boolean complete;

    public Actor assignedTo; // nullable
    public Actor createdBy;

    public Instant createdAt;
    public Instant completedAt;

    public static class Actor {
        public Long id;
        public String fullName;
    }
}
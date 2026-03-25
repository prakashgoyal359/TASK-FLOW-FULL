package com.taskmanager.task.dto;

import jakarta.validation.constraints.NotBlank;

public class SubtaskRequest {
    @NotBlank
    public String title;
    public Long assignedTo; // optional
}
package com.taskmanager.task.dto;

public class SubtaskSummary {
    public int total;
    public int completed;
    public SubtaskSummary(int total, int completed) {
        this.total = total; this.completed = completed;
    }
}
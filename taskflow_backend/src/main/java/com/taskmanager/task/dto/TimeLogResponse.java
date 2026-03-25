package com.taskmanager.task.dto;

import java.time.LocalDate;
import java.time.Instant;

public class TimeLogResponse {
    public Long id;
    public String type;          // "Timer" or "Manual"
    public int durationMinutes;
    public LocalDate logDate;
    public String note;
    public String loggedBy;      // full name
    public Instant createdAt;
}

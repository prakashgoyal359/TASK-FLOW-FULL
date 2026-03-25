package com.taskmanager.task.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public class TimeLogRequest {
    @Min(1)
    public int durationMinutes;       // 1..?
    @NotNull
    public LocalDate logDate;         // date work was done
    public String note;               // optional
}

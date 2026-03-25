package com.taskmanager.task.dto;

import java.time.LocalDateTime;

public class TimerState {
    public boolean running;
    public LocalDateTime startTime;

    public TimerState(boolean running, LocalDateTime startTime) {
        this.running = running;
        this.startTime = startTime;
    }
}
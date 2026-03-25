package com.taskmanager.task.dto;

import java.time.Instant;

public class SessionView {
    public String jti;
    public String device;
    public String ip;
    public Instant issuedAt;
    public Instant lastActive;
    public boolean current; // UI highlight
}
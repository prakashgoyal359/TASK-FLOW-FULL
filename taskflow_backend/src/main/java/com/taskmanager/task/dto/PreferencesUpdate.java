package com.taskmanager.task.dto;

import com.taskmanager.task.model.UserPreferences.Theme;

public class PreferencesUpdate {
    public Theme theme;                // LIGHT/DARK/SYSTEM
    public Boolean notifyAssigned;
    public Boolean notifyComment;
    public Boolean notifySubtask;
    public Boolean notifyOverdue;
    public Boolean notifyTeam;
    public String avatarColour;        // optional
    public String bio;                 // optional
}
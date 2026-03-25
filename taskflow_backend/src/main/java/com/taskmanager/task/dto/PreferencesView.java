package com.taskmanager.task.dto;

import com.taskmanager.task.model.UserPreferences.Theme;

public class PreferencesView {
    public Theme theme;
    public boolean notifyAssigned;
    public boolean notifyComment;
    public boolean notifySubtask;
    public boolean notifyOverdue;
    public boolean notifyTeam;
    public String avatarColour;
    public String bio;
}
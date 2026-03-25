package com.taskmanager.task.dto;

import java.util.List;

public class TeamResponse {
    public Long id;
    public String name;
    public String description;
    public Long managerId;
    public String managerName;
    public List<UserSummary> members;
}

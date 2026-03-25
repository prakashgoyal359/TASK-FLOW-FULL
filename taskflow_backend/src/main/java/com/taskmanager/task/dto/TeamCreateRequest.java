package com.taskmanager.task.dto;
//TeamCreateRequest
public class TeamCreateRequest  {
    public String name;
    public String description;
    public Long managerId; // Admin can specify. Manager can omit -> self.
}

 
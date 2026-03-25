package com.taskmanager.task.dto;


import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

import com.taskmanager.task.model.Priority;
import com.taskmanager.task.model.TaskStatus;

public class TaskRequest {

    @NotBlank(message = "Task title is required")
    private String title;

    private String description;

    @NotNull(message = "Due date is required")
    private LocalDate dueDate;

    private TaskStatus status = TaskStatus.TODO;
    private Priority priority = Priority.MEDIUM;
    private Long assignedTo;
    public TaskRequest() {
    }

    public TaskRequest(String title, String description, LocalDate dueDate, TaskStatus status, Priority priority) {
        this.title = title;
        this.description = description;
        this.dueDate = dueDate;
        this.status = status;
        this.priority=priority;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }
 
    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
 
    public LocalDate getDueDate() {
        return dueDate;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }
 
    public TaskStatus getStatus() {
        return status;
    }

    public void setStatus(TaskStatus status) {
        this.status = status;
    }

public Priority getPriority() { return priority; }
    public void setPriority(Priority priority) { this.priority = priority; }

    public Long getAssignedTo() { return assignedTo; }
       public void setAssignedTo(Long assignedTo) { this.assignedTo = assignedTo; }

}

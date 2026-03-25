package com.taskmanager.task.dto;

//package com.taskmanager.task.dto;

import java.time.LocalDate;

import com.taskmanager.task.model.Priority;
import com.taskmanager.task.model.Task;
import com.taskmanager.task.model.TaskStatus;

public record TaskResponse(
     Long id,
     String title,
     String description,
     LocalDate dueDate,
     TaskStatus status,
     Priority priority, 
     Assignee assignee
) {
 public record Assignee(Long id, String fullName) {}

 public static TaskResponse from(Task t) {
     Assignee a = null;
     if (t.getAssignee() != null) {
         a = new Assignee(t.getAssignee().getId(), t.getAssignee().getFullName());
     }
     return new TaskResponse(
             t.getId(),
             t.getTitle(),
             t.getDescription(),
             t.getDueDate(),
             t.getStatus(),
             t.getPriority(),
             a
     );
 }
}
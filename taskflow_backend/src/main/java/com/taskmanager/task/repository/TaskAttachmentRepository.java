// src/main/java/com/taskmanager/task/repository/TaskAttachmentRepository.java
package com.taskmanager.task.repository;

import com.taskmanager.task.model.TaskAttachment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TaskAttachmentRepository extends JpaRepository<TaskAttachment, Long> {
    List<TaskAttachment> findByTaskIdOrderByUploadedAtDesc(Long taskId);
    long countByTaskId(Long taskId);
}
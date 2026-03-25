package com.taskmanager.task.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.taskmanager.task.model.TaskComment;

import java.util.List;

public interface CommentRepository extends JpaRepository<TaskComment, Long> {
    List<TaskComment> findByTaskIdOrderByCreatedAtAsc(Long taskId);
}
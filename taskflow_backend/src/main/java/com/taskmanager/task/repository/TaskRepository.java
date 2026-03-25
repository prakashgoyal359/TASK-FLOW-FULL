package com.taskmanager.task.repository;


import org.springframework.data.jpa.repository.JpaRepository;

import com.taskmanager.task.model.Task;
import com.taskmanager.task.model.User;

import java.util.List;

public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findByUser(User user);

List<Task> findByAssignee(User assignee);

    // ✅ Optional: handy ordered variant
    List<Task> findByAssigneeOrderByDueDateAsc(User assignee);

}



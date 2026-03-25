package com.taskmanager.task.repository;

import com.taskmanager.task.model.ActiveTimer;
import com.taskmanager.task.model.Task;
import com.taskmanager.task.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ActiveTimerRepository extends JpaRepository<ActiveTimer, Long> {
    Optional<ActiveTimer> findByTaskAndUser(Task task, User user);
    void deleteByTaskAndUser(Task task, User user);
}
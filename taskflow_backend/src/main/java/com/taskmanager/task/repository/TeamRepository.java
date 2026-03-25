package com.taskmanager.task.repository;

import com.taskmanager.task.model.Team;
import com.taskmanager.task.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TeamRepository extends JpaRepository<Team, Long> {
    List<Team> findByManager(User manager);
}
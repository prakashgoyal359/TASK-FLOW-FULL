package com.taskmanager.task.repository;

import com.taskmanager.task.model.UserSession;
import com.taskmanager.task.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserSessionRepository extends JpaRepository<UserSession, String> {
    List<UserSession> findByUserOrderByLastActiveDesc(User user);
    void deleteByUserAndJtiNot(User user, String exceptJti);
}
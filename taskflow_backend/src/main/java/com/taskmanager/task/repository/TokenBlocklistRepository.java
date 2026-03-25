package com.taskmanager.task.repository;

import com.taskmanager.task.model.TokenBlocklist;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TokenBlocklistRepository extends JpaRepository<TokenBlocklist, String> {
    boolean existsById(String jti);
}
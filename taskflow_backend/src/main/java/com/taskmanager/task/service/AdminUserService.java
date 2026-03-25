package com.taskmanager.task.service;

import com.taskmanager.task.dto.UserListItem;
import com.taskmanager.task.model.Role;
import com.taskmanager.task.model.User;
import com.taskmanager.task.repository.UserRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AdminUserService {

    private final UserRepository userRepository;

    public AdminUserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @PreAuthorize("hasRole('ADMIN')")
    public List<UserListItem> listUsers() {
        return userRepository.findAll().stream().map(u -> {
            var dto = new UserListItem();
            dto.id = u.getId();
            dto.fullName = u.getFullName();
            dto.email = u.getEmail();
            dto.role = u.getRole();
            dto.isActive = u.isActive();
            return dto;
        }).toList();
    }

    @PreAuthorize("hasRole('ADMIN')")
    public void changeRole(Long userId, Role role) {
        User u = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        u.setRole(role);
        userRepository.save(u);
    }

    @PreAuthorize("hasRole('ADMIN')")
    public void changeStatus(Long userId, boolean isActive) {
        User u = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        u.setActive(isActive);
        userRepository.save(u);
    }

    @PreAuthorize("hasRole('ADMIN')")
    public void deleteUser(Long userId) {
        userRepository.deleteById(userId);
    }
}

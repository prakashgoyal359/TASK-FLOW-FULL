package com.taskmanager.task.controller;

import com.taskmanager.task.dto.ChangeRoleRequest;
import com.taskmanager.task.dto.ChangeStatusRequest;
import com.taskmanager.task.dto.UserListItem;
import com.taskmanager.task.service.AdminUserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController @RequestMapping("/api/admin/users")
@CrossOrigin
public class AdminUserController {

    private final AdminUserService service;

    public AdminUserController(AdminUserService service) {
        this.service = service;
    }

    @GetMapping
    public List<UserListItem> list() {
        return service.listUsers();
    }

    @PatchMapping("/{id}/role")
    public ResponseEntity<Void> changeRole(@PathVariable Long id, @RequestBody ChangeRoleRequest req) {
        service.changeRole(id, req.role);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<Void> changeStatus(@PathVariable Long id, @RequestBody ChangeStatusRequest req) {
        service.changeStatus(id, req.isActive);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.deleteUser(id);
        return ResponseEntity.noContent().build();
    }
}

package com.taskmanager.task.controller;


import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import com.taskmanager.task.dto.AuthResponse;
import com.taskmanager.task.dto.LoginRequest;
import com.taskmanager.task.dto.RegisterRequest;
import com.taskmanager.task.service.AuthService;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin
//(origins="http://localhost:57847/")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
        authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }
}

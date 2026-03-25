package com.taskmanager.task.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class UserProfileUpdate {
    @NotBlank public String fullName;
    @NotBlank @Email public String email;
    public String avatarColour;              // "#2635BE"
    @Size(max = 200) public String bio;
    // when email changes, client must also send currentPassword (security)
    public String currentPassword;
}

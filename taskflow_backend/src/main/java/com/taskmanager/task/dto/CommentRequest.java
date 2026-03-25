package com.taskmanager.task.dto;


import jakarta.validation.constraints.NotBlank;

public class CommentRequest {
    @NotBlank
    public String body;

	public String getBody() {
		return body;
	}

	public void setBody(String body) {
		this.body = body;
	}

    // optional: getters/setters or keep as public fields for simple DTOs
}
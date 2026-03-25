package com.taskmanager.task.dto;

import java.time.Instant;

public class CommentResponse {
    public Long id;
    public Long taskId;
    public Author author;
    public String body;
    public Instant createdAt;

    // Nested type is fine if it's only used here
    public static class Author {
        public Long id;
        public String fullName;
    }
}
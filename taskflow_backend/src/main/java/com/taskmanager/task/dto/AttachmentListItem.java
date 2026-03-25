// src/main/java/com/taskmanager/task/dto/AttachmentListItem.java
package com.taskmanager.task.dto;

import java.time.Instant;

public class AttachmentListItem {
    public Long id;
    public String originalName;
    public String mimeType;
    public long fileSizeBytes;
    public Instant uploadedAt;
    public Long uploaderId;
    public String uploaderName;
}
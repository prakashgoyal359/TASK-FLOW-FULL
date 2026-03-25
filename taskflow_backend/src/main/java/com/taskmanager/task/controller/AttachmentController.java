// src/main/java/com/taskmanager/task/controller/AttachmentController.java
package com.taskmanager.task.controller;

import com.taskmanager.task.dto.AttachmentListItem;
import com.taskmanager.task.model.TaskAttachment;
import com.taskmanager.task.service.AttachmentService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.Principal;
import java.util.List;

@RestController
@CrossOrigin
public class AttachmentController {

    private final AttachmentService service;

    public AttachmentController(AttachmentService service) {
        this.service = service;
    }

    @PostMapping(path = "/api/tasks/{taskId}/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public AttachmentListItem upload(@PathVariable Long taskId,
                                     @RequestParam("file") MultipartFile file,
                                     Principal principal) {
        return service.upload(taskId, principal.getName(), file);
    }

    @GetMapping("/api/tasks/{taskId}/attachments")
    public List<AttachmentListItem> list(@PathVariable Long taskId, Principal principal) {
        return service.list(taskId, principal.getName());
    }

    @GetMapping("/api/attachments/{id}/download")
    public ResponseEntity<byte[]> download(@PathVariable Long id, Principal principal) {
        TaskAttachment a = service.getForDownload(id, principal.getName());
        String encoded = URLEncoder.encode(a.getOriginalName(), StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(a.getMimeType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename*=UTF-8''" + encoded)
                .body(a.getFileData());
    }

    @DeleteMapping("/api/attachments/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, Principal principal) {
        service.delete(id, principal.getName());
        return ResponseEntity.noContent().build();
    }
}
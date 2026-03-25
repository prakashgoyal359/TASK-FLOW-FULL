// src/main/java/com/taskmanager/task/service/AttachmentService.java
package com.taskmanager.task.service;

import com.taskmanager.task.dto.AttachmentListItem;
import com.taskmanager.task.model.Role;
import com.taskmanager.task.model.Task;
import com.taskmanager.task.model.TaskAttachment;
import com.taskmanager.task.model.User;
import com.taskmanager.task.repository.TaskAttachmentRepository;
import com.taskmanager.task.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;

@Service
public class AttachmentService {

    private static final long MAX_BYTES = 5L * 1024 * 1024; // 5 MB
    private static final Set<String> ALLOWED = Set.of(
            "image/jpeg","image/png","image/gif",
            "application/pdf",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/vnd.ms-excel",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "text/plain",
            "application/zip"
    );

    private final TaskAttachmentRepository repo;
    private final TaskService taskService;
    private final UserRepository userRepo;

    public AttachmentService(TaskAttachmentRepository repo,
                             TaskService taskService,
                             UserRepository userRepo) {
        this.repo = repo;
        this.taskService = taskService;
        this.userRepo = userRepo;
    }

    /** List metadata (fast; no BLOBs) */
    public List<AttachmentListItem> list(Long taskId, String email) {
        Task t = taskService.getTaskByIdVisibleToUser(taskId, email); // 404/403 if not visible
        return repo.findByTaskIdOrderByUploadedAtDesc(t.getId()).stream().map(a -> {
            AttachmentListItem dto = new AttachmentListItem();
            dto.id = a.getId();
            dto.originalName = a.getOriginalName();
            dto.mimeType = a.getMimeType();
            dto.fileSizeBytes = a.getFileSizeBytes();
            dto.uploadedAt = a.getUploadedAt();
            dto.uploaderId = a.getUploader().getId();
            dto.uploaderName = a.getUploader().getFullName();
            return dto;
        }).toList();
    }

    /** Upload one file; DB LONGBLOB. */
    public AttachmentListItem upload(Long taskId, String email, MultipartFile file) {
        if (file == null || file.isEmpty())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File required");

        if (file.getSize() > MAX_BYTES)
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "File exceeds 5 MB limit");

        String type = file.getContentType();
        if (type == null || !ALLOWED.contains(type))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File type not allowed");

        Task task = taskService.getTaskByIdVisibleToUser(taskId, email);
        long count = repo.countByTaskId(task.getId());
        if (count >= 5)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Maximum 5 files reached");

        User uploader = userRepo.findByEmail(email).orElseThrow();
        // Writer roles: Admin/Manager/Member can upload; Viewer read-only
        if (uploader.getRole() == Role.VIEWER)
            throw new AccessDeniedException("Read-only role");

        TaskAttachment a = new TaskAttachment();
        a.setTask(task);
        a.setUploader(uploader);
        a.setOriginalName(safeName(file.getOriginalFilename()));
        a.setMimeType(type);
        a.setFileSizeBytes(file.getSize());
        try {
            a.setFileData(file.getBytes());
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to read file");
        }

        a = repo.save(a);

        AttachmentListItem dto = new AttachmentListItem();
        dto.id = a.getId();
        dto.originalName = a.getOriginalName();
        dto.mimeType = a.getMimeType();
        dto.fileSizeBytes = a.getFileSizeBytes();
        dto.uploadedAt = a.getUploadedAt();
        dto.uploaderId = uploader.getId();
        dto.uploaderName = uploader.getFullName();
        return dto;
    }

    /** Download: returns entity (including bytes) after visibility check */
    public TaskAttachment getForDownload(Long id, String email) {
        TaskAttachment a = repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Attachment not found"));
        // ensure user can see parent task
        taskService.getTaskByIdVisibleToUser(a.getTask().getId(), email);
        return a;
    }

    /** Delete: Admin/Manager/uploader only */
    public void delete(Long id, String email) {
        TaskAttachment a = repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Attachment not found"));
        User me = userRepo.findByEmail(email).orElseThrow();
        boolean allowed = me.getRole() == Role.ADMIN
                || me.getRole() == Role.MANAGER
                || a.getUploader().getId().equals(me.getId());
        if (!allowed) throw new AccessDeniedException("Not allowed");
        repo.delete(a);
    }

    private String safeName(String fn) {
        if (fn == null) return "file";
        // strip path and control chars
        fn = fn.replace("\\","/"); fn = fn.substring(fn.lastIndexOf('/')+1);
        return fn.replaceAll("[\\r\\n]", "_");
    }
}
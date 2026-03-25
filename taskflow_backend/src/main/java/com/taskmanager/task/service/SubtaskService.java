package com.taskmanager.task.service;

import com.taskmanager.task.dto.SubtaskRequest;
import com.taskmanager.task.dto.SubtaskResponse;
import com.taskmanager.task.dto.SubtaskSummary;
import com.taskmanager.task.dto.SubtaskUpdateRequest;
import com.taskmanager.task.model.Subtask;
import com.taskmanager.task.model.Task;
import com.taskmanager.task.model.User;
import com.taskmanager.task.repository.SubtaskRepository;
import com.taskmanager.task.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

@Service
public class SubtaskService {

    private final SubtaskRepository repo;
    private final TaskService taskService;
    private final UserRepository userRepo;

    public SubtaskService(SubtaskRepository repo, TaskService taskService, UserRepository userRepo) {
        this.repo = repo;
        this.taskService = taskService;
        this.userRepo = userRepo;
    }

    /** list all subtasks a user can view (owner or assignee) */
    public List<SubtaskResponse> list(Long taskId, String email) {
        // ensures 404 if task not found and 403 if not visible to user
        Task task = taskService.getTaskByIdVisibleToUser(taskId, email);
        return repo.findByTaskIdOrderByCreatedAtAsc(task.getId()).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public SubtaskResponse create(Long taskId, String email, SubtaskRequest req) {
        if (req == null || req.title == null || req.title.trim().isEmpty())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Subtask title required");

        Task task = taskService.getTaskByIdVisibleToUser(taskId, email);

        // Writer permission: Admin/Manager/Member allowed (Viewer not)
        User current = userRepo.findByEmail(email).orElseThrow();
        switch (current.getRole()) {
            case ADMIN: case MANAGER: case MEMBER: break;
            default: throw new AccessDeniedException("Read-only");
        }

        Subtask st = new Subtask();
        st.setTask(task);
        st.setTitle(req.title.trim());
        st.setCreatedBy(current);

        if (req.assignedTo != null) {
            User assignee = userRepo.findById(req.assignedTo)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid assignee id"));
            st.setAssignedTo(assignee);
        }

        Subtask saved = repo.save(st);
        return toDto(saved);
    }

    @Transactional
    public SubtaskResponse update(Long id, String email, SubtaskUpdateRequest req) {
        Subtask st = repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Subtask not found"));

        // visible?
        taskService.getTaskByIdVisibleToUser(st.getTask().getId(), email);

        // Writer permission: Admin/Manager/Member or creator
        User current = userRepo.findByEmail(email).orElseThrow();
        boolean canWrite = current.getRole() == com.taskmanager.task.model.Role.ADMIN
                || current.getRole() == com.taskmanager.task.model.Role.MANAGER
                || current.getRole() == com.taskmanager.task.model.Role.MEMBER
                || (st.getCreatedBy() != null && st.getCreatedBy().getEmail().equalsIgnoreCase(email));
        if (!canWrite) throw new AccessDeniedException("Read-only");

        if (req.title != null && !req.title.trim().isEmpty()) st.setTitle(req.title.trim());
        if (req.assignedTo != null) {
            User assignee = userRepo.findById(req.assignedTo)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid assignee id"));
            st.setAssignedTo(assignee);
        } else if (req.assignedTo == null) {
            // leave unchanged if null (PUT semantics simplified to partial update)
        }

        return toDto(repo.save(st));
    }

    @Transactional
    public SubtaskResponse toggle(Long id, String email) {
        Subtask st = repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Subtask not found"));

        // visible?
        taskService.getTaskByIdVisibleToUser(st.getTask().getId(), email);

        // Writer permission: Admin/Manager/Member or creator
        User current = userRepo.findByEmail(email).orElseThrow();
        boolean canWrite = current.getRole() == com.taskmanager.task.model.Role.ADMIN
                || current.getRole() == com.taskmanager.task.model.Role.MANAGER
                || current.getRole() == com.taskmanager.task.model.Role.MEMBER
                || (st.getCreatedBy() != null && st.getCreatedBy().getEmail().equalsIgnoreCase(email));
        if (!canWrite) throw new AccessDeniedException("Read-only");

        st.setComplete(!st.isComplete());
        st.setCompletedAt(st.isComplete() ? Instant.now() : null);
        return toDto(repo.save(st));
    }

    @Transactional
    public void delete(Long id, String email) {
        Subtask st = repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Subtask not found"));

        // visible?
        taskService.getTaskByIdVisibleToUser(st.getTask().getId(), email);

        // Admin/Manager/creator can delete (SRS)
        User current = userRepo.findByEmail(email).orElseThrow();
        boolean canDelete = current.getRole() == com.taskmanager.task.model.Role.ADMIN
                || current.getRole() == com.taskmanager.task.model.Role.MANAGER
                || (st.getCreatedBy() != null && st.getCreatedBy().getEmail().equalsIgnoreCase(email));
        if (!canDelete) throw new AccessDeniedException("Not allowed to delete this subtask");

        repo.delete(st);
    }

    public SubtaskSummary summary(Long taskId, String email) {
        taskService.getTaskByIdVisibleToUser(taskId, email);
        long total = repo.countByTaskId(taskId);
        long completed = repo.countByTaskIdAndCompleteTrue(taskId);
        return new SubtaskSummary((int) total, (int) completed);
    }

    private SubtaskResponse toDto(Subtask st) {
        SubtaskResponse dto = new SubtaskResponse();
        dto.id = st.getId();
        dto.taskId = st.getTask().getId();
        dto.title = st.getTitle();
        dto.complete = st.isComplete();
        dto.createdAt = st.getCreatedAt();
        dto.completedAt = st.getCompletedAt();

        dto.createdBy = new SubtaskResponse.Actor();
        dto.createdBy.id = st.getCreatedBy().getId();
        dto.createdBy.fullName = st.getCreatedBy().getFullName();

        if (st.getAssignedTo() != null) {
            dto.assignedTo = new SubtaskResponse.Actor();
            dto.assignedTo.id = st.getAssignedTo().getId();
            dto.assignedTo.fullName = st.getAssignedTo().getFullName();
        }
        return dto;
    }
}

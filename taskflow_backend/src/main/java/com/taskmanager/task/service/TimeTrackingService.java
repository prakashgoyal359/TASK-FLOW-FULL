package com.taskmanager.task.service;

import com.taskmanager.task.dto.TimeLogRequest;
import com.taskmanager.task.dto.TimeLogResponse;
import com.taskmanager.task.dto.TimerState;
import com.taskmanager.task.model.*;
import com.taskmanager.task.repository.ActiveTimerRepository;
import com.taskmanager.task.repository.TaskTimeLogRepository;
import com.taskmanager.task.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class TimeTrackingService {

    private final TaskService taskService;
    private final UserRepository userRepo;
    private final TaskTimeLogRepository logRepo;
    private final ActiveTimerRepository timerRepo;

    public TimeTrackingService(TaskService taskService,
                               UserRepository userRepo,
                               TaskTimeLogRepository logRepo,
                               ActiveTimerRepository timerRepo) {
        this.taskService = taskService;
        this.userRepo = userRepo;
        this.logRepo = logRepo;
        this.timerRepo = timerRepo;
    }

    // ---- Timer state ----
    public TimerState getTimerState(Long taskId, String email) {
        Task task = taskService.getTaskByIdVisibleToUser(taskId, email);
        User me = userRepo.findByEmail(email).orElseThrow();
        return timerRepo.findByTaskAndUser(task, me)
                .map(t -> new TimerState(true, t.getStartTime()))
                .orElse(new TimerState(false, null));
    }

    // ---- Start ----
    public void start(Long taskId, String email) {
        Task task = taskService.getTaskByIdVisibleToUser(taskId, email);
        User me = userRepo.findByEmail(email).orElseThrow();
        denyViewer(me);

        if (timerRepo.findByTaskAndUser(task, me).isPresent())
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A timer is already running");

        ActiveTimer t = new ActiveTimer();
        t.setTask(task);
        t.setUser(me);
        t.setStartTime(LocalDateTime.now());
        timerRepo.save(t);
    }

    // ---- Stop ----
    public TimeLogResponse stop(Long taskId, String email) {
        Task task = taskService.getTaskByIdVisibleToUser(taskId, email);
        User me = userRepo.findByEmail(email).orElseThrow();
        denyViewer(me);

        ActiveTimer t = timerRepo.findByTaskAndUser(task, me)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "No active timer"));

        int minutes = (int) Math.max(0, Duration.between(t.getStartTime(), LocalDateTime.now()).toMinutes());

        TaskTimeLog log = new TaskTimeLog();
        log.setTask(task);
        log.setLoggedBy(me);
        log.setDurationMinutes(minutes);
        log.setLogDate(LocalDate.now());
        log.setManual(false);
        logRepo.save(log);

        timerRepo.delete(t);

        return toDto(log);
    }

    // ---- Manual log ----
    public TimeLogResponse manual(Long taskId, String email, TimeLogRequest req) {
        Task task = taskService.getTaskByIdVisibleToUser(taskId, email);
        User me = userRepo.findByEmail(email).orElseThrow();
        denyViewer(me);

        if (req == null || req.durationMinutes <= 0 || req.logDate == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid time entry");

        TaskTimeLog log = new TaskTimeLog();
        log.setTask(task);
        log.setLoggedBy(me);
        log.setDurationMinutes(req.durationMinutes);
        log.setLogDate(req.logDate);
        log.setNote(req.note);
        log.setManual(true);
        logRepo.save(log);

        return toDto(log);
    }

    public List<TimeLogResponse> list(Long taskId, String email) {
        Task task = taskService.getTaskByIdVisibleToUser(taskId, email);
        return logRepo.findByTaskIdOrderByLogDateDesc(task.getId()).stream().map(this::toDto).toList();
    }

    public int total(Long taskId, String email) {
        taskService.getTaskByIdVisibleToUser(taskId, email);
        return logRepo.totalMinutesForTask(taskId);
    }

    public void delete(Long id, String email) {
        TaskTimeLog log = logRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Time log not found"));

        // visibility
        taskService.getTaskByIdVisibleToUser(log.getTask().getId(), email);

        // Only manual entries can be deleted (SRS)
        if (!log.isManual())
            throw new AccessDeniedException("Timer-generated entries cannot be deleted");

        User me = userRepo.findByEmail(email).orElseThrow();
        boolean allowed = me.getRole() == Role.ADMIN || me.getRole() == Role.MANAGER
                || log.getLoggedBy().getId().equals(me.getId());
        if (!allowed) throw new AccessDeniedException("Not allowed");
        logRepo.delete(log);
    }

    private void denyViewer(User u) {
        if (u.getRole() == Role.VIEWER)
            throw new AccessDeniedException("Read-only role");
    }

    private TimeLogResponse toDto(TaskTimeLog t) {
        TimeLogResponse r = new TimeLogResponse();
        r.id = t.getId();
        r.type = t.isManual() ? "Manual" : "Timer";
        r.durationMinutes = t.getDurationMinutes();
        r.logDate = t.getLogDate();
        r.note = t.getNote();
        r.loggedBy = t.getLoggedBy().getFullName();
        r.createdAt = t.getCreatedAt();
        return r;
    }
}
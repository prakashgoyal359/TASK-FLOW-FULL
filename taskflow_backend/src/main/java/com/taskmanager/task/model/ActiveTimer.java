package com.taskmanager.task.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
  name = "active_timers",
  uniqueConstraints = @UniqueConstraint(name = "uq_timer_task_user", columnNames = {"task_id","user_id"})
)
public class ActiveTimer {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name="task_id", nullable=false)
    private Task task;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name="user_id", nullable=false)
    private User user;

    @Column(name="start_time", nullable=false)
    private LocalDateTime startTime;

    public Long getId() { return id; }
    public Task getTask() { return task; }
    public void setTask(Task task) { this.task = task; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public LocalDateTime getStartTime() { return startTime; }
    public void setStartTime(LocalDateTime startTime) { this.startTime = startTime; }
}
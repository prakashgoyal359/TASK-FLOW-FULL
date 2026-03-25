package com.taskmanager.task.repository;

import com.taskmanager.task.model.TaskTimeLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface TaskTimeLogRepository extends JpaRepository<TaskTimeLog, Long> {
    List<TaskTimeLog> findByTaskIdOrderByLogDateDesc(Long taskId);

    @Query("select coalesce(sum(t.durationMinutes),0) from TaskTimeLog t where t.task.id = :taskId")
    int totalMinutesForTask(Long taskId);
}
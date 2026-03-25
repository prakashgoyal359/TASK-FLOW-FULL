package com.taskmanager.task.service;


import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.taskmanager.task.dto.TaskRequest;
import com.taskmanager.task.dto.UserSummary;
import com.taskmanager.task.model.ActivityType;
import com.taskmanager.task.model.Priority;
import com.taskmanager.task.model.Task;
import com.taskmanager.task.model.TaskStatus;
import com.taskmanager.task.model.User;
import com.taskmanager.task.repository.TaskRepository;
import com.taskmanager.task.repository.UserRepository;

import java.util.List;

@Service
public class TaskService {

    private final ActivityService activityService;

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;

    public TaskService(TaskRepository taskRepository,
                       UserRepository userRepository,ActivityService activityService) {
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.activityService = activityService;
    }

    public List<Task> getTasks(String email) {
        User user = userRepository.findByEmail(email).orElseThrow();
        return taskRepository.findByUser(user);
    }
    

public List<Task> getAssignedToMe(String email) {
        User assignee = userRepository.findByEmail(email).orElseThrow();
        // order by due date ascending; adjust to your preference
        return taskRepository.findByAssigneeOrderByDueDateAsc(assignee);
    }


public Task getTaskByIdForUser(Long id, String email) {
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));
        if (!task.getUser().getEmail().equals(email)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Forbidden");
        }
        return task;
    }


public Task getTaskByIdVisibleToUser(Long id, String email) {
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));

        boolean isOwner = task.getUser() != null && email.equalsIgnoreCase(task.getUser().getEmail());
        boolean isAssignee = task.getAssignee() != null && email.equalsIgnoreCase(task.getAssignee().getEmail());

        if (!isOwner && !isAssignee) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Forbidden");
        }
        return task;
    }

public Task createTask(TaskRequest req, String ownerEmail) {
        User owner = userRepository.findByEmail(ownerEmail).orElseThrow();

        Task task = new Task();
        task.setTitle(req.getTitle());
        task.setDescription(req.getDescription());
        task.setDueDate(req.getDueDate());
        task.setStatus(req.getStatus() != null ? req.getStatus() : TaskStatus.TODO);
        task.setPriority(req.getPriority() != null ? req.getPriority() : Priority.MEDIUM); 

        task.setUser(owner); // creator

        if (req.getAssignedTo() != null) {
            User assignee = userRepository.findById(req.getAssignedTo())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid assignee id"));
            task.setAssignee(assignee);
        } else {
            task.setAssignee(null);
        }

        Task saved = taskRepository.save(task);
activityService.log(
        ActivityType.TASK_CREATED,
        ownerEmail,
        saved.getId(),
        saved.getTitle(),
        "Created task: " + saved.getTitle()
);

        return saved;
//        taskRepository.save(task);
    }

//    public Task createTask(Task task, String email) {
//        User user = userRepository.findByEmail(email).orElseThrow();
//        task.setUser(user);
//        return taskRepository.save(task);
//    }

//    public Task updateTask(Long id, Task updatedTask, String email) {
//
//        Task task = taskRepository.findById(id).orElseThrow();
//
//        if (!task.getUser().getEmail().equals(email)) {
//            throw new RuntimeException("Forbidden");
//        }
//
//        task.setTitle(updatedTask.getTitle());
//        task.setDescription(updatedTask.getDescription());
//        task.setDueDate(updatedTask.getDueDate());
//        task.setStatus(updatedTask.getStatus());
//
//        return taskRepository.save(task);
//    }

public Task updateTask(Long id, TaskRequest req, String email) {
        Task task = taskRepository.findById(id).orElseThrow();

        if (!task.getUser().getEmail().equals(email)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Forbidden");
        }

var oldStatus   = task.getStatus();
    var oldPriority = task.getPriority();
    var oldDue      = task.getDueDate();
    Long oldAssigneeId = task.getAssignee() != null ? task.getAssignee().getId() : null;

        task.setTitle(req.getTitle());
        task.setDescription(req.getDescription());
        task.setDueDate(req.getDueDate());
        if (req.getStatus() != null) task.setStatus(req.getStatus());

if (req.getPriority() != null) {
        task.setPriority(req.getPriority());
    } else if (task.getPriority() == null) {
        task.setPriority(Priority.MEDIUM);
    }

        if (req.getAssignedTo() != null) {
            User assignee = userRepository.findById(req.getAssignedTo())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid assignee id"));
            task.setAssignee(assignee);
        } else {
            task.setAssignee(null); // unassign
        }

Task saved = taskRepository.save(task);

    // ✅ granular logs
    if (oldStatus != saved.getStatus()) {
        activityService.log(
            ActivityType.STATUS_CHANGED, email, saved.getId(), saved.getTitle(),
            "Status changed: " + oldStatus + " → " + saved.getStatus()
        );
    }
    if (oldPriority != saved.getPriority()) {
        activityService.log(
            ActivityType.PRIORITY_CHANGED, email, saved.getId(), saved.getTitle(),
            "Priority changed: " + oldPriority + " → " + saved.getPriority()

        		 );
        		    }
        		    if ((oldDue != null && !oldDue.equals(saved.getDueDate())) || (oldDue == null && saved.getDueDate() != null)) {
        		        activityService.log(
        		            ActivityType.DUE_DATE_CHANGED, email, saved.getId(), saved.getTitle(),
        		            "Due date changed"
        		        );
        		    }
        		    Long newAssigneeId = saved.getAssignee() != null ? saved.getAssignee().getId() : null;
        		    if ((oldAssigneeId != null && !oldAssigneeId.equals(newAssigneeId)) || (oldAssigneeId == null && newAssigneeId != null)) {
        		        activityService.log(
        		            ActivityType.ASSIGNEE_CHANGED, email, saved.getId(), saved.getTitle(),

        		            "Assignee changed"
        		                  );
        		              }

        		              // generic update (optional, only if nothing else changed)
        		              if (oldStatus == saved.getStatus()
        		                      && oldPriority == saved.getPriority()
        		                      && ((oldDue == null && saved.getDueDate() == null) || (oldDue != null && oldDue.equals(saved.getDueDate())))
        		                      && ((oldAssigneeId == null && newAssigneeId == null) || (oldAssigneeId != null && oldAssigneeId.equals(newAssigneeId)))) {
        		                  activityService.log(
        		                      ActivityType.TASK_UPDATED, email, saved.getId(), saved.getTitle(),
        		                      "Updated task: " + saved.getTitle()
        		                  );
        		              }
        return saved;
    }


public void deleteTask(Long id, String email) {
       Task task = taskRepository.findById(id).orElseThrow();
       if (!task.getUser().getEmail().equals(email)) {
           throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Forbidden");
       }

Long taskId = task.getId();
    String title = task.getTitle();

       taskRepository.delete(task);
       

activityService.log(
        ActivityType.TASK_DELETED,
        email,
        taskId,
        title,
        "Deleted task: " + title
    );

   }

   /** ✅ List users for the dropdown */
   public List<UserSummary> listUsers() {
       return userRepository.findAll().stream()
               .map(u -> new UserSummary(u.getId(), u.getFullName()))
               .toList();
   }

//    public void deleteTask(Long id, String email) {
//        Task task = taskRepository.findById(id).orElseThrow();
//
//        if (!task.getUser().getEmail().equals(email)) {
//            throw new RuntimeException("Forbidden");
//        }
//
//        taskRepository.delete(task);
//    }
}
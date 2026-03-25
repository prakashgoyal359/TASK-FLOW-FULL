//package com.taskmanager.task.controller;
//
//
//import org.springframework.http.ResponseEntity;
//import org.springframework.web.bind.annotation.*;
//
//import com.taskmanager.task.model.Task;
//import com.taskmanager.task.service.TaskService;
//
//import java.security.Principal;
//import java.util.List;
//
//@RestController
//@RequestMapping("/api/tasks")
//@CrossOrigin
////(origins="http://localhost:50590/")
//public class TaskController {
//
//    private final TaskService taskService;
//
//    public TaskController(TaskService taskService) {
//        this.taskService = taskService;
//    }
//
//   
//    @GetMapping
//    public List<Task> getTasks(Principal principal) {
//        return taskService.getTasks(principal.getName());
//    }
//    
//
//@GetMapping("/{id}")
//    public ResponseEntity<Task> getTask(@PathVariable Long id, Principal principal) {
//        Task t = taskService.getTaskByIdForUser(id, principal.getName());
//        return ResponseEntity.ok(t);
//    }
//
//
//    @PostMapping
//    public Task createTask(@RequestBody Task task, Principal principal) {
//        return taskService.createTask(task, principal.getName());
//    }
//
//    @PutMapping("/{id}")
//    public Task updateTask(@PathVariable Long id,
//                           @RequestBody Task task,
//                           Principal principal) {
//        return taskService.updateTask(id, task, principal.getName());
//    }
//
//    @DeleteMapping("/{id}")
//    public void deleteTask(@PathVariable Long id,
//                           Principal principal) {
//        taskService.deleteTask(id, principal.getName());
//    }
//}




 package com.taskmanager.task.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.taskmanager.task.dto.TaskRequest;
import com.taskmanager.task.dto.TaskResponse;
import com.taskmanager.task.dto.UserSummary;
import com.taskmanager.task.model.Task;
import com.taskmanager.task.service.TaskService;
import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    // ---------- TASKS ----------
    @GetMapping("/tasks")
    public List<TaskResponse> getTasks(Principal principal) {
        return taskService.getTasks(principal.getName()).stream()
                .map(TaskResponse::from)
                .toList();
    }

    @GetMapping("/tasks/{id}")
    public ResponseEntity<TaskResponse> getTask(@PathVariable Long id, Principal principal) {
        Task t = taskService.getTaskByIdForUser(id, principal.getName());
        return ResponseEntity.ok(TaskResponse.from(t));
    }
    

@GetMapping("/assigned-to-me")
    public List<TaskResponse> assignedToMe(Principal principal) {
	return taskService.getAssignedToMe(principal.getName()).stream()
            .map(TaskResponse::from)
            .toList();
    }


    @PostMapping("/tasks")
    public TaskResponse createTask(@RequestBody TaskRequest req, Principal principal) {
        Task t = taskService.createTask(req, principal.getName());
        return TaskResponse.from(t);
    }

    @PutMapping("/tasks/{id}")
    public TaskResponse updateTask(@PathVariable Long id,
                                   @RequestBody TaskRequest req,
                                   Principal principal) {
        Task t = taskService.updateTask(id, req, principal.getName());
        return TaskResponse.from(t);
    }

    @DeleteMapping("/tasks/{id}")
    public void deleteTask(@PathVariable Long id, Principal principal) {
        taskService.deleteTask(id, principal.getName());
    }

    // ---------- USERS (for dropdown) ----------
    @GetMapping("/users")
    public List<UserSummary> listUsers(Principal principal) {
        // Auth required by SecurityConfig; password never exposed
        return taskService.listUsers();
    }
}

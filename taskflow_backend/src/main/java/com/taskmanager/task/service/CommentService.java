package com.taskmanager.task.service;



import com.taskmanager.task.dto.CommentRequest;
import com.taskmanager.task.dto.CommentResponse;
import com.taskmanager.task.model.ActivityType;
import com.taskmanager.task.model.Task;
import com.taskmanager.task.model.TaskComment;
import com.taskmanager.task.model.User;
import com.taskmanager.task.repository.CommentRepository;
import com.taskmanager.task.repository.TaskRepository;
import com.taskmanager.task.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

//com.taskmanager.task.service.CommentService

import org.springframework.transaction.annotation.Transactional;

@Service
public class CommentService {

 private final CommentRepository commentRepo;
 private final TaskRepository taskRepo;
 private final UserRepository userRepo;
 private final ActivityService activityService;

 public CommentService(CommentRepository commentRepo,
                       TaskRepository taskRepo,
                       UserRepository userRepo,ActivityService activityService) {
     this.commentRepo = commentRepo;
     this.taskRepo = taskRepo;
     this.userRepo = userRepo;
     this.activityService=activityService;
 }

 public List<CommentResponse> getComments(Long taskId) {
     ensureTaskExists(taskId);
     return commentRepo.findByTaskIdOrderByCreatedAtAsc(taskId)
                       .stream().map(this::toDto).toList();
 }

 @Transactional
 public CommentResponse addComment(Long taskId, String email, CommentRequest req) {
     if (req == null || req.getBody() == null || req.getBody().trim().isEmpty()) {
         throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Comment body required");
     }
     Task task = taskRepo.findById(taskId)
         .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));

     User author = userRepo.findByEmail(email)
         .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

     TaskComment c = new TaskComment();
     c.setTask(task);
     c.setAuthor(author);
     c.setBody(req.getBody().trim());
     TaskComment saved = commentRepo.save(c);
     
    

  // ✅ LOG
  activityService.log(
      ActivityType.COMMENT_ADDED,
      email,
      task.getId(),
      task.getTitle(),
      "Commented on: " + task.getTitle()
  );

  return toDto(saved);
    
 }

 @Transactional
 public void deleteComment(Long commentId, String email) {
     TaskComment c = commentRepo.findById(commentId)
         .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Comment not found"));

     // Only author can delete
     if (!c.getAuthor().getEmail().equals(email)) {
         throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not allowed to delete this comment");
     }

Long taskId = c.getTask().getId();
String taskTitle = c.getTask().getTitle();



     commentRepo.delete(c);
     activityService.log(
    		    ActivityType.COMMENT_DELETED,
    		    email,
    		    taskId,
    		    taskTitle,
    		    "Deleted a comment on: " + taskTitle
    		);
 }

 private void ensureTaskExists(Long taskId) {
     if (!taskRepo.existsById(taskId)) {
         throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found");
     }
 }

 private CommentResponse toDto(TaskComment c) {
     CommentResponse dto = new CommentResponse();
     dto.id = c.getId();
     dto.taskId = c.getTask().getId();
     dto.body = c.getBody();
     dto.createdAt = c.getCreatedAt();
     dto.author = new CommentResponse.Author();
     dto.author.id = c.getAuthor().getId();
     dto.author.fullName = c.getAuthor().getFullName();
     return dto;
 }
}
package com.taskmanager.task.controller;


import com.taskmanager.task.dto.CommentRequest;
import com.taskmanager.task.dto.CommentResponse;
import com.taskmanager.task.service.CommentService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

//com.taskmanager.task.controller.CommentController
@CrossOrigin(origins="*")
@RestController
@RequestMapping("/api/tasks/{taskId}/comments")
public class CommentController {

 private final CommentService commentService;
 public CommentController(CommentService commentService) {
     this.commentService = commentService;
 }

 @GetMapping
 public List<CommentResponse> list(@PathVariable Long taskId, Principal principal) {
     // Optional: enforce ownership by email here as well
     return commentService.getComments(taskId);
 }

 @PostMapping
 @ResponseStatus(HttpStatus.CREATED)
 public CommentResponse add(@PathVariable Long taskId,
                            @RequestBody @jakarta.validation.Valid CommentRequest req,
                            Principal principal) {
     // principal.getName() is your username/email from JWT
     return commentService.addComment(taskId, principal.getName(), req);
 }

 @DeleteMapping("/{commentId}")
 @ResponseStatus(HttpStatus.NO_CONTENT)
 public void delete(@PathVariable Long taskId, @PathVariable Long commentId, Principal principal) {
     commentService.deleteComment(commentId, principal.getName());
 }
}

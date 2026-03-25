package com.taskmanager.task.model;

import jakarta.persistence.*;
import java.io.Serializable;

import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(name = "user_preferences")
public class UserPreferences implements Serializable {

    @Id
    private Long userId; // PK == users.id

    @OneToOne(fetch = FetchType.LAZY)
    @MapsId
    @JoinColumn(name = "user_id")
    @JsonIgnore
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Theme theme = Theme.LIGHT;

    @Column(name = "avatar_colour", length = 7, nullable = false)
    private String avatarColour = "#2635BE";

    @Column(length = 200)
    private String bio;

    @Column(nullable = false) private boolean notifyAssigned = true;
    @Column(nullable = false) private boolean notifyComment  = true;
    @Column(nullable = false) private boolean notifySubtask  = true;
    @Column(nullable = false) private boolean notifyOverdue  = true;
    @Column(nullable = false) private boolean notifyTeam     = true;

    public enum Theme { LIGHT, DARK, SYSTEM }

	public Long getUserId() {
		return userId;
	}

	public void setUserId(Long userId) {
		this.userId = userId;
	}

	public User getUser() {
		return user;
	}

	public void setUser(User user) {
		this.user = user;
	}

	public Theme getTheme() {
		return theme;
	}

	public void setTheme(Theme theme) {
		this.theme = theme;
	}

	public String getAvatarColour() {
		return avatarColour;
	}

	public void setAvatarColour(String avatarColour) {
		this.avatarColour = avatarColour;
	}

	public String getBio() {
		return bio;
	}

	public void setBio(String bio) {
		this.bio = bio;
	}

	public boolean isNotifyAssigned() {
		return notifyAssigned;
	}

	public void setNotifyAssigned(boolean notifyAssigned) {
		this.notifyAssigned = notifyAssigned;
	}

	public boolean isNotifyComment() {
		return notifyComment;
	}

	public void setNotifyComment(boolean notifyComment) {
		this.notifyComment = notifyComment;
	}

	public boolean isNotifySubtask() {
		return notifySubtask;
	}

	public void setNotifySubtask(boolean notifySubtask) {
		this.notifySubtask = notifySubtask;
	}

	public boolean isNotifyOverdue() {
		return notifyOverdue;
	}

	public void setNotifyOverdue(boolean notifyOverdue) {
		this.notifyOverdue = notifyOverdue;
	}

	public boolean isNotifyTeam() {
		return notifyTeam;
	}

	public void setNotifyTeam(boolean notifyTeam) {
		this.notifyTeam = notifyTeam;
	}

    // getters/setters...
}
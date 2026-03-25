package com.taskmanager.task.service;

import com.taskmanager.task.config.CurrentUser;
import com.taskmanager.task.dto.TeamCreateRequest;
import com.taskmanager.task.dto.TeamResponse;
import com.taskmanager.task.dto.UserSummary;
import com.taskmanager.task.model.Team;
import com.taskmanager.task.model.TeamMember;
import com.taskmanager.task.model.TeamMemberId;
import com.taskmanager.task.model.User;
import com.taskmanager.task.repository.TeamMemberRepository;
import com.taskmanager.task.repository.TeamRepository;
import com.taskmanager.task.repository.UserRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TeamService {

    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final UserRepository userRepository;
    private final CurrentUser currentUser; // ✅ injected

    public TeamService(TeamRepository teamRepository,
                       TeamMemberRepository teamMemberRepository,
                       UserRepository userRepository,
                       CurrentUser currentUser) {
        this.teamRepository = teamRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.userRepository = userRepository;
        this.currentUser = currentUser;
    }

    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public TeamResponse createTeam(TeamCreateRequest req) {
        boolean isAdmin = hasAdminRole();
        User manager = (req.managerId != null && isAdmin)
                ? userRepository.findById(req.managerId).orElseThrow()
                : userRepository.findById(currentUser.id()).orElseThrow();

        Team t = new Team();
        t.setName(req.name);
        t.setDescription(req.description);
        t.setManager(manager);
        t = teamRepository.save(t);

        TeamMember tm = new TeamMember();
        tm.setTeam(t);
        tm.setUser(manager);
        tm.setId(new TeamMemberId(t.getId(), manager.getId()));
        teamMemberRepository.save(tm);

        return toDto(t);
    }

    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public void addMember(Long teamId, Long userId) {
        Team team = teamRepository.findById(teamId).orElseThrow();
        requireAdminOrOwnManager(team);
        User user = userRepository.findById(userId).orElseThrow();
        if (!teamMemberRepository.existsByTeamAndUser(team, user)) {
            teamMemberRepository.save(new TeamMember(team, user));
        }
    }

    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public void removeMember(Long teamId, Long userId) {
        Team team = teamRepository.findById(teamId).orElseThrow();
        requireAdminOrOwnManager(team);
        User user = userRepository.findById(userId).orElseThrow();
        teamMemberRepository.deleteByTeamAndUser(team, user);
    }

    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public List<TeamResponse> getMyTeams() {
        if (hasAdminRole()) {
            return teamRepository.findAll().stream().map(this::toDto).toList();
        }
        User me = userRepository.findById(currentUser.id()).orElseThrow();
        return teamRepository.findByManager(me).stream().map(this::toDto).toList();
    }

    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public TeamResponse getTeam(Long id) {
        Team t = teamRepository.findById(id).orElseThrow();
        requireAdminOrOwnManager(t);
        return toDto(t);
    }

    private boolean hasAdminRole() { return "ADMIN".equals(currentUser.role()); }

    private void requireAdminOrOwnManager(Team t) {
        if (hasAdminRole()) return;
        if (!t.getManager().getId().equals(currentUser.id())) {
            throw new org.springframework.security.access.AccessDeniedException("Forbidden");
        }
    }

    private TeamResponse toDto(Team t) {
        TeamResponse r = new TeamResponse();
        r.id = t.getId();
        r.name = t.getName();
        r.description = t.getDescription();
        r.managerId = t.getManager().getId();
        r.managerName = t.getManager().getFullName();
        var members = teamMemberRepository.findByTeam(t).stream()
                .map(tm -> new UserSummary(tm.getUser().getId(), tm.getUser().getFullName()))
                .toList();
        r.members = members;
        return r;
    }
}
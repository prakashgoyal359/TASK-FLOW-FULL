package com.taskmanager.task.repository;

import com.taskmanager.task.model.TeamMember;
import com.taskmanager.task.model.TeamMemberId;
import com.taskmanager.task.model.Team;
import com.taskmanager.task.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TeamMemberRepository extends JpaRepository<TeamMember, TeamMemberId> {
    List<TeamMember> findByUser(User user);
    List<TeamMember> findByTeam(Team team);
    boolean existsByTeamAndUser(Team team, User user);
    void deleteByTeamAndUser(Team team, User user);
}

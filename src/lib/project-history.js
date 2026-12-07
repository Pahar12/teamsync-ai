/**
 * Aggregates project, team, membership, task, and contribution history data
 * for the Team Owner / Faculty Administration oversight dashboard.
 */

export function isProjectOngoing(status) {
  const normalized = (status || 'RECRUITING').toUpperCase();
  return normalized !== 'COMPLETED' && normalized !== 'ARCHIVED';
}

export function buildProjectHistoryOverview({
  projects = [],
  teams = [],
  memberships = [],
  tasks = [],
  contributions = [],
  usersMap = new Map(),
}) {
  const teamsByProject = new Map();
  teams.forEach(t => {
    if (!teamsByProject.has(t.projectId)) teamsByProject.set(t.projectId, []);
    teamsByProject.get(t.projectId).push(t);
  });

  const membershipsByTeam = new Map();
  memberships.forEach(m => {
    if (!membershipsByTeam.has(m.teamId)) membershipsByTeam.set(m.teamId, []);
    membershipsByTeam.get(m.teamId).push(m);
  });

  const tasksByTeam = new Map();
  tasks.forEach(tk => {
    if (!tasksByTeam.has(tk.teamId)) tasksByTeam.set(tk.teamId, []);
    tasksByTeam.get(tk.teamId).push(tk);
  });

  const contribsByTeam = new Map();
  contributions.forEach(ce => {
    if (!contribsByTeam.has(ce.teamId)) contribsByTeam.set(ce.teamId, []);
    contribsByTeam.get(ce.teamId).push(ce);
  });

  // Deduplicate projects by id in case any duplicate entries exist in storage
  const uniqueProjectsMap = new Map();
  projects.forEach(p => {
    if (p && p.id && !uniqueProjectsMap.has(p.id)) {
      uniqueProjectsMap.set(p.id, p);
    }
  });
  const dedupedProjects = Array.from(uniqueProjectsMap.values());

  const enrichedProjects = dedupedProjects.map(p => {
    const projectTeams = teamsByProject.get(p.id) || [];
    const projectTasks = projectTeams.flatMap(t => tasksByTeam.get(t.id) || []);
    const projectContribs = projectTeams
      .flatMap(t => (contribsByTeam.get(t.id) || []).map(c => ({ ...c, teamName: t.name })))
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    // Per-user contribution aggregation within this project
    const contribByUser = new Map();
    projectContribs.forEach(c => {
      if (!c.userId) return;
      const cur = contribByUser.get(c.userId) || { points: 0, count: 0 };
      cur.points += Number(c.weight || 0);
      cur.count += 1;
      contribByUser.set(c.userId, cur);
    });

    // Per-user completed task counts within this project
    const completedTasksByUser = new Map();
    projectTasks.forEach(t => {
      if (t.status === 'COMPLETED' && t.assignedToId) {
        completedTasksByUser.set(t.assignedToId, (completedTasksByUser.get(t.assignedToId) || 0) + 1);
      }
    });

    // Deduplicated members across all teams for this project
    const uniqueMembers = new Map();
    projectTeams.forEach(t => {
      (membershipsByTeam.get(t.id) || []).forEach(m => {
        if (uniqueMembers.has(m.userId)) return;
        const fallbackUser = usersMap.get(m.userId);
        const userName = m.userName || fallbackUser?.name || 'Team Member';
        const userEmail = m.userEmail || fallbackUser?.email || '';
        const userRole = m.userRole || fallbackUser?.role || 'STUDENT';
        const avatarUrl = m.avatarUrl ?? fallbackUser?.avatarUrl ?? null;
        const userContrib = contribByUser.get(m.userId) || { points: 0, count: 0 };

        uniqueMembers.set(m.userId, {
          userId: m.userId,
          role: m.role || 'MEMBER',
          joinedAt: m.joinedAt,
          teamId: t.id,
          teamName: t.name,
          contributionPoints: Number(userContrib.points.toFixed(1)),
          contributionCount: userContrib.count,
          tasksCompleted: completedTasksByUser.get(m.userId) || 0,
          user: {
            id: m.userId,
            name: userName,
            email: userEmail,
            role: userRole,
            avatarUrl,
          },
        });
      });
    });

    const members = Array.from(uniqueMembers.values()).sort(
      (a, b) => b.contributionPoints - a.contributionPoints
    );

    const formattedContribs = projectContribs.slice(0, 30).map(ce => {
      const fallbackUser = ce.userId ? usersMap.get(ce.userId) : null;
      const userName = ce.userName || fallbackUser?.name || 'Teammate';
      const avatarUrl = ce.userAvatarUrl ?? fallbackUser?.avatarUrl ?? null;
      return {
        ...ce,
        user: ce.userId
          ? { id: ce.userId, name: userName, avatarUrl }
          : null,
      };
    });

    const totalTasks = projectTasks.length;
    const completedTasks = projectTasks.filter(t => t.status === 'COMPLETED').length;
    const inProgressTasks = projectTasks.filter(t => t.status === 'IN_PROGRESS').length;
    const inReviewTasks = projectTasks.filter(t => t.status === 'IN_REVIEW').length;
    const todoTasks = projectTasks.filter(t => t.status === 'TODO').length;

    const totalPoints = projectContribs.reduce((sum, c) => sum + Number(c.weight || 0), 0);
    const ownerFallback = p.ownerId ? usersMap.get(p.ownerId) : null;

    let milestones = p.milestones;
    if (typeof milestones === 'string') {
      try {
        milestones = JSON.parse(milestones || '[]');
      } catch {
        milestones = [];
      }
    }

    return {
      id: p.id,
      title: p.title,
      description: p.description,
      category: p.category,
      status: p.status || 'RECRUITING',
      isOngoing: isProjectOngoing(p.status),
      deadline: p.deadline,
      expectedTeamSize: p.expectedTeamSize || 4,
      weeklyMeetingHours: p.weeklyMeetingHours || 4,
      workloadHours: p.workloadHours || 60,
      milestones: Array.isArray(milestones) ? milestones : [],
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      owner: p.ownerId
        ? {
            id: p.ownerId,
            name: p.ownerName || ownerFallback?.name || 'Project Owner',
            email: p.ownerEmail || ownerFallback?.email || '',
            avatarUrl: p.ownerAvatarUrl ?? ownerFallback?.avatarUrl ?? null,
          }
        : null,
      teams: projectTeams.map(t => ({ id: t.id, name: t.name, status: t.status })),
      members,
      memberCount: members.length,
      taskStats: {
        total: totalTasks,
        completed: completedTasks,
        inProgress: inProgressTasks,
        inReview: inReviewTasks,
        todo: todoTasks,
        completionPercent: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      },
      contributionStats: {
        totalEvents: projectContribs.length,
        totalPoints: Number(totalPoints.toFixed(1)),
        latestContribution: formattedContribs[0] || null,
        history: formattedContribs,
      },
    };
  });

  const ongoingProjects = enrichedProjects.filter(p => p.isOngoing);
  const activeMemberIds = new Set(ongoingProjects.flatMap(p => p.members.map(m => m.userId)));

  return {
    summary: {
      totalProjects: enrichedProjects.length,
      ongoingCount: ongoingProjects.length,
      inProgressCount: enrichedProjects.filter(p => p.status === 'IN_PROGRESS').length,
      recruitingCount: enrichedProjects.filter(p => p.status === 'RECRUITING').length,
      completedCount: enrichedProjects.filter(p => p.status === 'COMPLETED').length,
      totalActiveMembers: activeMemberIds.size,
      totalContributions: enrichedProjects.reduce(
        (sum, p) => sum + p.contributionStats.totalEvents,
        0
      ),
    },
    projects: enrichedProjects,
  };
}

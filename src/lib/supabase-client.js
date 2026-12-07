/**
 * TeamSync AI - Direct Supabase Database Client Layer
 * Connects directly to Supabase PostgreSQL without Prisma ORM.
 */
import { supabaseQuery, isSupabaseAvailable } from './supabase-db.js';
import { buildProjectHistoryOverview } from './project-history.js';

function formatUser(row, profile, skills = [], availability = []) {
  if (!row) return null;
  const studentProfile = profile
    ? {
        id: profile.id,
        userId: profile.userId,
        department: profile.department,
        academicYear: profile.academicYear,
        interests: typeof profile.interests === 'string' ? JSON.parse(profile.interests || '[]') : profile.interests || [],
        preferredRoles: typeof profile.preferredRoles === 'string' ? JSON.parse(profile.preferredRoles || '[]') : profile.preferredRoles || [],
        weeklyAvailabilityHours: profile.weeklyAvailabilityHours,
        learningGoals: profile.learningGoals,
        currentCommitments: profile.currentCommitments,
        workloadCapacity: profile.workloadCapacity,
        bio: profile.bio,
      }
    : null;

  const userSkills = skills.map(s => ({
    id: s.id,
    userId: s.userId || row.id,
    skillId: s.skillId || s.id,
    skillName: s.skillName || s.name,
    proficiencyLevel: s.proficiencyLevel || 3,
    verified: Boolean(s.verified),
    skill: {
      id: s.skillId || s.id,
      name: s.skillName || s.name,
      category: s.category || 'Engineering',
    },
  }));

  const availabilitySlots = availability.map(a => ({
    id: a.id,
    userId: a.userId || row.id,
    dayOfWeek: a.dayOfWeek,
    startHour: a.startHour,
    endHour: a.endHour,
  }));

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.passwordHash,
    role: row.role,
    avatarUrl: row.avatarUrl,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    studentProfile,
    userSkills,
    availabilitySlots,
  };
}

export const supabaseDb = {
  isAvailable: isSupabaseAvailable,

  // --- USERS ---
  async findUserByEmail(email) {
    const userRes = await supabaseQuery('SELECT * FROM "User" WHERE LOWER(email) = LOWER($1) LIMIT 1', [email]);
    if (userRes.rows.length === 0) return null;
    const user = userRes.rows[0];

    const [profRes, skillsRes, availRes] = await Promise.all([
      supabaseQuery('SELECT * FROM "StudentProfile" WHERE "userId" = $1 LIMIT 1', [user.id]),
      supabaseQuery(
        `SELECT us.*, s.name as "skillName", s.category 
         FROM "UserSkill" us 
         JOIN "Skill" s ON us."skillId" = s.id 
         WHERE us."userId" = $1`,
        [user.id]
      ),
      supabaseQuery('SELECT * FROM "AvailabilitySlot" WHERE "userId" = $1', [user.id]),
    ]);

    return formatUser(user, profRes.rows[0], skillsRes.rows, availRes.rows);
  },

  async findUserById(id) {
    const userRes = await supabaseQuery('SELECT * FROM "User" WHERE id = $1 LIMIT 1', [id]);
    if (userRes.rows.length === 0) return null;
    const user = userRes.rows[0];

    const [profRes, skillsRes, availRes] = await Promise.all([
      supabaseQuery('SELECT * FROM "StudentProfile" WHERE "userId" = $1 LIMIT 1', [user.id]),
      supabaseQuery(
        `SELECT us.*, s.name as "skillName", s.category 
         FROM "UserSkill" us 
         JOIN "Skill" s ON us."skillId" = s.id 
         WHERE us."userId" = $1`,
        [user.id]
      ),
      supabaseQuery('SELECT * FROM "AvailabilitySlot" WHERE "userId" = $1', [user.id]),
    ]);

    return formatUser(user, profRes.rows[0], skillsRes.rows, availRes.rows);
  },

  async createUser({ email, passwordHash, name, role = 'STUDENT', department = 'Computer Science', academicYear = 3, avatarUrl = null }) {
    const id = `usr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date();
    const userRes = await supabaseQuery(
      `INSERT INTO "User" (id, email, "passwordHash", name, role, "avatarUrl", "createdAt", "updatedAt") 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
       RETURNING *`,
      [id, email.toLowerCase().trim(), passwordHash, name.trim(), role, avatarUrl, now, now]
    );

    const user = userRes.rows[0];

    // Create student profile with dynamic department & academicYear
    const cleanYear = Number(academicYear) || 3;
    const cleanDept = department || 'Computer Science';
    const profRes = await supabaseQuery(
      `INSERT INTO "StudentProfile" (id, "userId", department, "academicYear", interests, "preferredRoles", "weeklyAvailabilityHours", "workloadCapacity", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [`prof-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`, id, cleanDept, cleanYear, '["Web Development", "AI/ML"]', '["Full-Stack Developer"]', 15, 20, now, now]
    );

    return formatUser(user, profRes.rows[0]);
  },

  async updateUserProfile(userId, data) {
    const now = new Date();
    if (data.name) {
      await supabaseQuery('UPDATE "User" SET name = $1, "updatedAt" = $2 WHERE id = $3', [data.name.trim(), now, userId]);
    }
    if (data.avatarUrl !== undefined) {
      await supabaseQuery('UPDATE "User" SET "avatarUrl" = $1, "updatedAt" = $2 WHERE id = $3', [data.avatarUrl || null, now, userId]);
    }

    const p = data.profile || data;
    const hasProfileUpdates = p.department !== undefined ||
      p.academicYear !== undefined ||
      p.interests !== undefined ||
      p.preferredRoles !== undefined ||
      p.weeklyAvailabilityHours !== undefined ||
      p.learningGoals !== undefined ||
      p.currentCommitments !== undefined ||
      p.workloadCapacity !== undefined ||
      p.bio !== undefined;

    if (hasProfileUpdates) {
      const cleanInterests = typeof p.interests === 'string'
        ? p.interests
        : p.interests ? JSON.stringify(p.interests) : null;
      const cleanPreferredRoles = typeof p.preferredRoles === 'string'
        ? p.preferredRoles
        : p.preferredRoles ? JSON.stringify(p.preferredRoles) : null;

      const existingProf = await supabaseQuery('SELECT id FROM "StudentProfile" WHERE "userId" = $1', [userId]);
      if (existingProf.rows.length > 0) {
        await supabaseQuery(
          `UPDATE "StudentProfile" 
           SET department = COALESCE($1, department),
               "academicYear" = COALESCE($2, "academicYear"),
               interests = COALESCE($3, interests),
               "preferredRoles" = COALESCE($4, "preferredRoles"),
               "weeklyAvailabilityHours" = COALESCE($5, "weeklyAvailabilityHours"),
               "learningGoals" = COALESCE($6, "learningGoals"),
               "currentCommitments" = COALESCE($7, "currentCommitments"),
               "workloadCapacity" = COALESCE($8, "workloadCapacity"),
               bio = COALESCE($9, bio),
               "updatedAt" = $10
           WHERE "userId" = $11`,
          [
            p.department || null,
            p.academicYear ? Number(p.academicYear) : null,
            cleanInterests,
            cleanPreferredRoles,
            p.weeklyAvailabilityHours ? Number(p.weeklyAvailabilityHours) : null,
            p.learningGoals || null,
            p.currentCommitments || null,
            p.workloadCapacity ? Number(p.workloadCapacity) : null,
            p.bio || null,
            now,
            userId,
          ]
        );
      } else {
        await supabaseQuery(
          `INSERT INTO "StudentProfile" (id, "userId", department, "academicYear", interests, "preferredRoles", "weeklyAvailabilityHours", "learningGoals", "currentCommitments", "workloadCapacity", bio, "createdAt", "updatedAt")
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
          [
            `prof-${Date.now()}`,
            userId,
            p.department || 'Computer Science',
            Number(p.academicYear) || 3,
            cleanInterests || '[]',
            cleanPreferredRoles || '[]',
            Number(p.weeklyAvailabilityHours) || 15,
            p.learningGoals || null,
            p.currentCommitments || null,
            Number(p.workloadCapacity) || 20,
            p.bio || null,
            now,
            now,
          ]
        );
      }
    }

    if (data.skills && Array.isArray(data.skills)) {
      await supabaseQuery('DELETE FROM "UserSkill" WHERE "userId" = $1', [userId]);
      for (const sk of data.skills) {
        const skillId = sk.skillId || sk.id;
        const level = Number(sk.proficiencyLevel || sk.level || 3);
        if (skillId) {
          await supabaseQuery(
            `INSERT INTO "UserSkill" (id, "userId", "skillId", "proficiencyLevel", verified) 
             VALUES ($1, $2, $3, $4, $5)`,
            [`usk-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`, userId, skillId, level, Boolean(sk.verified)]
          );
        }
      }
    }

    if (data.availability && Array.isArray(data.availability)) {
      await supabaseQuery('DELETE FROM "AvailabilitySlot" WHERE "userId" = $1', [userId]);
      for (const av of data.availability) {
        await supabaseQuery(
          `INSERT INTO "AvailabilitySlot" (id, "userId", "dayOfWeek", "startHour", "endHour") 
           VALUES ($1, $2, $3, $4, $5)`,
          [`aslot-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`, userId, Number(av.dayOfWeek), Number(av.startHour), Number(av.endHour)]
        );
      }
    }

    return this.findUserById(userId);
  },

  async getAllUsers() {
    const userRes = await supabaseQuery('SELECT * FROM "User" ORDER BY name ASC');
    const [profRes, skillsRes, availRes] = await Promise.all([
      supabaseQuery('SELECT * FROM "StudentProfile"'),
      supabaseQuery(
        `SELECT us.*, s.name as "skillName", s.category 
         FROM "UserSkill" us 
         JOIN "Skill" s ON us."skillId" = s.id`
      ),
      supabaseQuery('SELECT * FROM "AvailabilitySlot"'),
    ]);

    const profMap = new Map(profRes.rows.map(p => [p.userId, p]));
    const skillsMap = new Map();
    skillsRes.rows.forEach(s => {
      if (!skillsMap.has(s.userId)) skillsMap.set(s.userId, []);
      skillsMap.get(s.userId).push(s);
    });
    const availMap = new Map();
    availRes.rows.forEach(a => {
      if (!availMap.has(a.userId)) availMap.set(a.userId, []);
      availMap.get(a.userId).push(a);
    });

    return userRes.rows.map(u =>
      formatUser(u, profMap.get(u.id), skillsMap.get(u.id) || [], availMap.get(u.id) || [])
    );
  },

  async getAllSkills() {
    const res = await supabaseQuery('SELECT * FROM "Skill" ORDER BY category, name ASC');
    return res.rows;
  },

  // --- PROJECTS ---
  async getProjects() {
    const projRes = await supabaseQuery(
      `SELECT p.*, u.name as "ownerName", u.email as "ownerEmail" 
       FROM "Project" p 
       LEFT JOIN "User" u ON p."ownerId" = u.id 
       ORDER BY p."createdAt" DESC`
    );

    const [reqsRes, teamsRes] = await Promise.all([
      supabaseQuery(
        `SELECT pr.*, s.name as "skillName", s.category 
         FROM "ProjectRequirement" pr 
         JOIN "Skill" s ON pr."skillId" = s.id`
      ),
      supabaseQuery('SELECT id, "projectId", name FROM "Team"'),
    ]);

    const reqsMap = new Map();
    reqsRes.rows.forEach(r => {
      if (!reqsMap.has(r.projectId)) reqsMap.set(r.projectId, []);
      reqsMap.get(r.projectId).push({
        id: r.id,
        skillId: r.skillId,
        minProficiency: r.minProficiency,
        isRequired: r.isRequired,
        roleName: r.roleName,
        skill: { id: r.skillId, name: r.skillName, category: r.category },
      });
    });

    const teamsMap = new Map();
    teamsRes.rows.forEach(t => {
      if (!teamsMap.has(t.projectId)) teamsMap.set(t.projectId, []);
      teamsMap.get(t.projectId).push(t);
    });

    return projRes.rows.map(p => ({
      ...p,
      milestones: typeof p.milestones === 'string' ? JSON.parse(p.milestones || '[]') : p.milestones,
      owner: p.ownerId ? { id: p.ownerId, name: p.ownerName, email: p.ownerEmail } : null,
      requirements: reqsMap.get(p.id) || [],
      teamCount: (teamsMap.get(p.id) || []).length,
    }));
  },

  async getProjectById(id) {
    const projRes = await supabaseQuery(
      `SELECT p.*, u.name as "ownerName", u.email as "ownerEmail" 
       FROM "Project" p 
       LEFT JOIN "User" u ON p."ownerId" = u.id 
       WHERE p.id = $1 LIMIT 1`,
      [id]
    );
    if (projRes.rows.length === 0) return null;
    const p = projRes.rows[0];

    const [reqsRes, teamsRes] = await Promise.all([
      supabaseQuery(
        `SELECT pr.*, s.name as "skillName", s.category 
         FROM "ProjectRequirement" pr 
         JOIN "Skill" s ON pr."skillId" = s.id 
         WHERE pr."projectId" = $1`,
        [id]
      ),
      supabaseQuery('SELECT * FROM "Team" WHERE "projectId" = $1', [id]),
    ]);

    const teamIds = teamsRes.rows.map(t => t.id);
    let memberships = [];
    if (teamIds.length > 0) {
      const memRes = await supabaseQuery(
        `SELECT tm.*, u.name as "userName", u.email as "userEmail", u.role as "userRole", u."avatarUrl" 
         FROM "TeamMembership" tm 
         JOIN "User" u ON tm."userId" = u.id 
         WHERE tm."teamId" = ANY($1::text[])`,
        [teamIds]
      );
      memberships = memRes.rows;
    }

    const memMap = new Map();
    memberships.forEach(m => {
      if (!memMap.has(m.teamId)) memMap.set(m.teamId, []);
      memMap.get(m.teamId).push({
        userId: m.userId,
        role: m.role,
        joinedAt: m.joinedAt,
        user: { id: m.userId, name: m.userName, email: m.userEmail, role: m.userRole, avatarUrl: m.avatarUrl },
      });
    });

    return {
      ...p,
      milestones: typeof p.milestones === 'string' ? JSON.parse(p.milestones || '[]') : p.milestones,
      owner: p.ownerId ? { id: p.ownerId, name: p.ownerName, email: p.ownerEmail } : null,
      requirements: reqsRes.rows.map(r => ({
        id: r.id,
        skillId: r.skillId,
        minProficiency: r.minProficiency,
        isRequired: r.isRequired,
        roleName: r.roleName,
        skill: { id: r.skillId, name: r.skillName, category: r.category },
      })),
      teams: teamsRes.rows.map(t => ({
        ...t,
        members: memMap.get(t.id) || [],
      })),
    };
  },

  async createProject({ title, description, category, expectedTeamSize = 4, weeklyMeetingHours = 4, deadline, milestones = [], workloadHours = 60, ownerId, requirements = [] }) {
    const suffix = Math.random().toString(36).substring(2, 6);
    const id = `proj-${Date.now()}-${suffix}`;
    const now = new Date();
    await supabaseQuery(
      `INSERT INTO "Project" (id, title, description, category, "expectedTeamSize", "weeklyMeetingHours", deadline, milestones, "workloadHours", status, "ownerId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        id,
        title,
        description,
        category,
        expectedTeamSize,
        weeklyMeetingHours,
        new Date(deadline),
        JSON.stringify(milestones),
        workloadHours,
        'RECRUITING',
        ownerId,
        now,
        now,
      ]
    );

    // Create requirements
    for (const req of requirements) {
      await supabaseQuery(
        `INSERT INTO "ProjectRequirement" (id, "projectId", "skillId", "minProficiency", "isRequired", "roleName")
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [`req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`, id, req.skillId, req.minProficiency || 2, req.isRequired !== false, req.roleName || null]
      );
    }

    // Auto-create initial project team
    const teamId = `team-${Date.now()}-${suffix}`;
    await supabaseQuery(
      `INSERT INTO "Team" (id, name, "projectId", status, "createdAt", "updatedAt") 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [teamId, `${title} Core Team`, id, 'ACTIVE', now, now]
    );

    // Add owner as lead member
    await supabaseQuery(
      `INSERT INTO "TeamMembership" (id, "teamId", "userId", role, "joinedAt") 
       VALUES ($1, $2, $3, $4, $5)`,
      [`mem-${Date.now()}`, teamId, ownerId, 'PROJECT_LEAD', now]
    );

    return this.getProjectById(id);
  },

  // --- TEAMS ---
  async getTeamById(teamId) {
    const teamRes = await supabaseQuery('SELECT * FROM "Team" WHERE id = $1 LIMIT 1', [teamId]);
    if (teamRes.rows.length === 0) return null;
    const team = teamRes.rows[0];

    const [proj, memRes, taskRes, delivRes, disputesRes, contribRes, feedbackRes] = await Promise.all([
      this.getProjectById(team.projectId),
      supabaseQuery(
        `SELECT tm.*, u.name as "userName", u.email as "userEmail", u.role as "userRole", u."avatarUrl" 
         FROM "TeamMembership" tm 
         JOIN "User" u ON tm."userId" = u.id 
         WHERE tm."teamId" = $1`,
        [teamId]
      ),
      supabaseQuery('SELECT * FROM "Task" WHERE "teamId" = $1 ORDER BY "updatedAt" DESC, "createdAt" DESC', [teamId]),
      supabaseQuery('SELECT * FROM "Deliverable" WHERE "teamId" = $1 ORDER BY "createdAt" DESC', [teamId]),
      supabaseQuery('SELECT * FROM "ContributionDispute" WHERE "teamId" = $1 ORDER BY "createdAt" DESC', [teamId]),
      supabaseQuery(
        `SELECT ce.*, u.name as "userName", u.email as "userEmail", u."avatarUrl" as "userAvatarUrl"
         FROM "ContributionEvent" ce
         LEFT JOIN "User" u ON ce."userId" = u.id
         WHERE ce."teamId" = $1
         ORDER BY ce.timestamp DESC`,
        [teamId]
      ),
      supabaseQuery(
        `SELECT pf.*, u1.name as "fromUserName", u2.name as "toUserName", u2."avatarUrl" as "toUserAvatarUrl"
         FROM "PeerFeedback" pf
         LEFT JOIN "User" u1 ON pf."fromUserId" = u1.id
         LEFT JOIN "User" u2 ON pf."toUserId" = u2.id
         WHERE pf."teamId" = $1
         ORDER BY pf."createdAt" DESC`,
        [teamId]
      ),
    ]);

    const memberMap = new Map();
    const members = memRes.rows.map(m => {
      const userObj = { id: m.userId, name: m.userName, email: m.userEmail, role: m.userRole, avatarUrl: m.avatarUrl };
      memberMap.set(m.userId, userObj);
      return {
        userId: m.userId,
        role: m.role,
        joinedAt: m.joinedAt,
        user: userObj,
      };
    });

    const contributions = contribRes.rows.map(ce => ({
      ...ce,
      user: ce.userId
        ? { id: ce.userId, name: ce.userName, email: ce.userEmail, avatarUrl: ce.userAvatarUrl }
        : null,
    }));

    return {
      ...team,
      project: proj,
      members,
      tasks: taskRes.rows.map(t => ({
        ...t,
        assignedTo: t.assignedToId ? memberMap.get(t.assignedToId) || null : null,
      })),
      deliverables: delivRes.rows,
      disputes: disputesRes.rows,
      contributions,
      latestContribution: contributions[0] || null,
      feedbacks: feedbackRes.rows.map(fb => ({
        ...fb,
        fromUser: fb.fromUserId ? { id: fb.fromUserId, name: fb.fromUserName } : null,
        toUser: fb.toUserId ? { id: fb.toUserId, name: fb.toUserName, avatarUrl: fb.toUserAvatarUrl } : null,
      })),
    };
  },

  async addTeamMember(teamId, userId, role = 'MEMBER') {
    const team = await this.getTeamById(teamId);
    if (!team) throw new Error('Team not found');

    if (team.members.some(m => m.userId === userId)) {
      throw new Error('User is already a member of this team');
    }

    const maxSize = team.project?.expectedTeamSize || 4;
    if (team.members.length >= maxSize) {
      throw new Error(`Team capacity reached (max ${maxSize} members)`);
    }

    const id = `mem-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    await supabaseQuery(
      `INSERT INTO "TeamMembership" (id, "teamId", "userId", role, "joinedAt") 
       VALUES ($1, $2, $3, $4, $5)`,
      [id, teamId, userId, role, new Date()]
    );

    // Contribution event
    const user = await this.findUserById(userId);
    await supabaseQuery(
      `INSERT INTO "ContributionEvent" (id, "teamId", "userId", "eventType", title, details, weight, verified, timestamp) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        `evt-${Date.now()}`,
        teamId,
        userId,
        'PEER_HELP',
        `${user?.name || 'New member'} joined the team`,
        `Role assigned: ${role}`,
        0.5,
        true,
        new Date(),
      ]
    );

    return this.getTeamById(teamId);
  },

  // --- JOIN REQUESTS ---
  async createTeamJoinRequest({ teamId, userId, message }) {
    const team = await this.getTeamById(teamId);
    if (!team) throw new Error('Target team not found');

    if (team.members.some(m => m.userId === userId)) {
      throw new Error('You are already an active member of this team');
    }

    const maxSize = Math.max(6, team.project?.expectedTeamSize || 6);
    if (team.members.length >= maxSize) {
      throw new Error(`Team has already reached its maximum capacity (${maxSize} members)`);
    }

    const requester = await this.findUserById(userId);
    if (!requester) throw new Error('Requester user not found');

    const existingRes = await supabaseQuery(
      'SELECT * FROM "TeamJoinRequest" WHERE "teamId" = $1 AND "userId" = $2 LIMIT 1',
      [teamId, userId]
    );

    if (existingRes.rows.length > 0 && existingRes.rows[0].status === 'PENDING') {
      throw new Error('You have already submitted a pending join request to this team');
    }

    const now = new Date();
    let requestId;
    if (existingRes.rows.length > 0) {
      requestId = existingRes.rows[0].id;
      await supabaseQuery(
        'UPDATE "TeamJoinRequest" SET message = $1, status = $2, "updatedAt" = $3 WHERE id = $4',
        [message || '', 'PENDING', now, requestId]
      );
    } else {
      requestId = `req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      await supabaseQuery(
        'INSERT INTO "TeamJoinRequest" (id, "teamId", "userId", message, status, "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [requestId, teamId, userId, message || '', 'PENDING', now, now]
      );
    }

    const leadMember = team.members.find(m => m.role === 'PROJECT_LEAD' || m.role === 'LEAD');
    const recipientId = leadMember?.userId || team.project?.ownerId;

    if (recipientId && recipientId !== userId) {
      const notificationData = {
        requestId,
        teamId: team.id,
        teamName: team.name,
        projectId: team.projectId,
        projectTitle: team.project?.title,
        requesterId: requester.id,
        requesterName: requester.name,
        requesterEmail: requester.email,
        requesterAvatar: requester.avatarUrl,
        department: requester.profile?.department || 'Student',
        academicYear: requester.profile?.academicYear || 3,
        bio: requester.profile?.bio || null,
        interests: requester.profile?.interests || [],
        skills: requester.skills || [],
        message: message || null,
        status: 'PENDING',
        createdAt: now.toISOString(),
      };

      await this.createNotification({
        userId: recipientId,
        title: `Join Request: ${team.name}`,
        message: `${requester.name} requested to join ${team.name}`,
        type: 'JOIN_REQUEST',
        link: `/teams/${team.id}`,
        data: notificationData,
      });
    }

    await this.logAudit({
      userId,
      action: 'JOIN_REQUEST_SUBMITTED',
      entityType: 'TeamJoinRequest',
      entityId: requestId,
      details: `${requester.name} requested to join ${team.name}`,
    });

    return {
      id: requestId,
      teamId,
      userId,
      status: 'PENDING',
      teamName: team.name,
      requesterName: requester.name,
    };
  },

  async respondToJoinRequest({ requestId, approverId, decision }) {
    const normalizedDecision = decision.toUpperCase();
    if (normalizedDecision !== 'ACCEPT' && normalizedDecision !== 'REJECT') {
      throw new Error('Decision must be either ACCEPT or REJECT');
    }

    const reqRes = await supabaseQuery('SELECT * FROM "TeamJoinRequest" WHERE id = $1 LIMIT 1', [requestId]);
    if (reqRes.rows.length === 0) throw new Error('Join request record not found');
    const request = reqRes.rows[0];

    if (request.status !== 'PENDING') {
      throw new Error(`This join request has already been ${request.status.toLowerCase()}`);
    }

    const team = await this.getTeamById(request.teamId);
    if (!team) throw new Error('Team not found');

    const isProjectOwner = team.project?.ownerId === approverId;
    const isTeamLead = team.members.some(m => m.userId === approverId && (m.role === 'PROJECT_LEAD' || m.role === 'LEAD'));

    const approver = await this.findUserById(approverId);
    const isFacultyAdmin = approver?.role === 'FACULTY_ADMIN';

    if (!isProjectOwner && !isTeamLead && !isFacultyAdmin) {
      throw new Error('Unauthorized: Only the team owner or designated lead can approve/reject join requests');
    }

    const now = new Date();
    const newStatus = normalizedDecision === 'ACCEPT' ? 'APPROVED' : 'REJECTED';
    await supabaseQuery('UPDATE "TeamJoinRequest" SET status = $1, "updatedAt" = $2 WHERE id = $3', [newStatus, now, requestId]);

    const requester = await this.findUserById(request.userId);

    if (normalizedDecision === 'ACCEPT') {
      await this.addTeamMember(request.teamId, request.userId, 'MEMBER');

      await this.createNotification({
        userId: request.userId,
        title: 'Team Join Request Approved! 🎉',
        message: `Your request to join ${team.name} has been approved. You are now an active team member.`,
        type: 'JOIN_APPROVED',
        link: `/teams/${request.teamId}`,
        data: {
          requestId: request.id,
          teamId: request.teamId,
          teamName: team.name,
          status: 'APPROVED',
        },
      });

      // Mark approver request notifications as read
      await supabaseQuery(
        'UPDATE "Notification" SET read = true WHERE "userId" = $1 AND data LIKE $2',
        [approverId, `%${requestId}%`]
      );

      await this.logAudit({
        userId: approverId,
        action: 'JOIN_REQUEST_APPROVED',
        entityType: 'TeamJoinRequest',
        entityId: requestId,
        details: `Approved join request for ${requester?.name} into ${team.name}`,
      });

      return {
        success: true,
        status: 'APPROVED',
        team: await this.getTeamById(request.teamId),
      };
    } else {
      await this.createNotification({
        userId: request.userId,
        title: 'Team Join Request Declined',
        message: `Your request to join ${team.name} was declined by the team leadership.`,
        type: 'JOIN_REJECTED',
        link: '/projects',
        data: {
          requestId: request.id,
          teamId: request.teamId,
          teamName: team.name,
          status: 'REJECTED',
        },
      });

      await supabaseQuery(
        'UPDATE "Notification" SET read = true WHERE "userId" = $1 AND data LIKE $2',
        [approverId, `%${requestId}%`]
      );

      await this.logAudit({
        userId: approverId,
        action: 'JOIN_REQUEST_REJECTED',
        entityType: 'TeamJoinRequest',
        entityId: requestId,
        details: `Rejected join request for ${requester?.name} into ${team.name}`,
      });

      return {
        success: true,
        status: 'REJECTED',
      };
    }
  },

  // --- INVITATIONS ---
  async createTeamInvitation({ teamId, inviterId, inviteeId, role = 'Engineer' }) {
    const team = await this.getTeamById(teamId);
    if (!team) throw new Error('Target team workspace not found');

    if (team.members.some(m => m.userId === inviteeId)) {
      throw new Error('This user is already an active member of this project team.');
    }

    const [inviter, invitee] = await Promise.all([
      this.findUserById(inviterId),
      this.findUserById(inviteeId),
    ]);

    if (!inviter || !invitee) {
      throw new Error('Invalid inviter or candidate ID');
    }

    const project = team.project;
    const projectTitle = project ? project.title : team.name;

    const invitationId = `inv-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const invitationData = {
      invitationId,
      teamId: team.id,
      teamName: team.name,
      projectId: project?.id || null,
      projectTitle,
      role,
      inviterId: inviter.id,
      inviterName: inviter.name,
      inviterAvatar: inviter.avatarUrl,
      inviteeId: invitee.id,
      inviteeName: invitee.name,
      status: 'PENDING',
    };

    const notificationTitle = `Project Invitation: ${projectTitle}`;
    const notificationMessage = `${inviter.name} wants to add you to project "${projectTitle}" as ${role}!`;

    const notif = await this.createNotification({
      userId: inviteeId,
      title: notificationTitle,
      message: notificationMessage,
      type: 'PROJECT_INVITATION',
      link: `/teams/${team.id}`,
      data: invitationData,
    });

    return {
      id: invitationId,
      notificationId: notif.id,
      ...invitationData,
    };
  },

  async respondToTeamInvitation({ invitationId, userId, decision }) {
    const normalizedDecision = decision.toUpperCase();
    if (normalizedDecision !== 'ACCEPT' && normalizedDecision !== 'REJECT') {
      throw new Error('Decision must be either ACCEPT or REJECT');
    }

    const notifRes = await supabaseQuery(
      'SELECT * FROM "Notification" WHERE "userId" = $1 AND type = $2',
      [userId, 'PROJECT_INVITATION']
    );

    const targetNotif = notifRes.rows.find(n => {
      try {
        const parsed = JSON.parse(n.data || '{}');
        return parsed.invitationId === invitationId;
      } catch {
        return false;
      }
    });

    if (!targetNotif) {
      throw new Error('Invitation not found or not authorized for this user.');
    }

    const parsedData = JSON.parse(targetNotif.data || '{}');
    if (parsedData.status !== 'PENDING') {
      throw new Error(`This invitation has already been ${parsedData.status.toLowerCase()}.`);
    }

    const newStatus = normalizedDecision === 'ACCEPT' ? 'ACCEPTED' : 'DECLINED';
    parsedData.status = newStatus;

    await supabaseQuery(
      'UPDATE "Notification" SET data = $1, read = true WHERE id = $2',
      [JSON.stringify(parsedData), targetNotif.id]
    );

    const invitee = await this.findUserById(userId);

    if (normalizedDecision === 'ACCEPT') {
      await this.addTeamMember(parsedData.teamId, userId, parsedData.role || 'MEMBER');

      await this.createNotification({
        userId: parsedData.inviterId,
        title: 'Invitation Accepted! 🎉',
        message: `${invitee.name} accepted your invitation to join ${parsedData.projectTitle} as ${parsedData.role || 'Member'}!`,
        type: 'INVITATION_ACCEPTED',
        link: `/teams/${parsedData.teamId}`,
        data: {
          teamId: parsedData.teamId,
          projectId: parsedData.projectId,
          joinedUserId: userId,
          joinedUserName: invitee.name,
        },
      });

      return {
        success: true,
        status: 'ACCEPTED',
        teamId: parsedData.teamId,
      };
    } else {
      await this.createNotification({
        userId: parsedData.inviterId,
        title: 'Invitation Declined',
        message: `${invitee.name} declined the invitation to join ${parsedData.projectTitle}.`,
        type: 'INVITATION_REJECTED',
        link: `/projects/${parsedData.projectId || ''}`,
        data: {
          teamId: parsedData.teamId,
          projectId: parsedData.projectId,
          declinedUserId: userId,
          declinedUserName: invitee.name,
        },
      });

      return {
        success: true,
        status: 'DECLINED',
      };
    }
  },

  // --- TASKS ---
  async createTask({ teamId, title, description, priority = 'MEDIUM', assignedToId, createdById, dueDate, estimatedHours = 4, acceptanceCriteria }) {
    const id = `task-${Date.now()}`;
    const now = new Date();
    const res = await supabaseQuery(
      `INSERT INTO "Task" (id, "teamId", title, description, priority, "assignedToId", "createdById", "dueDate", "estimatedHours", "acceptanceCriteria", status, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING *`,
      [
        id,
        teamId,
        title,
        description || '',
        priority,
        assignedToId || null,
        createdById,
        dueDate ? new Date(dueDate) : null,
        Number(estimatedHours),
        acceptanceCriteria || 'Deliver code and pass reviews',
        'TODO',
        now,
        now,
      ]
    );

    // Contribution Event
    await supabaseQuery(
      `INSERT INTO "ContributionEvent" (id, "teamId", "userId", "taskId", "eventType", title, details, weight, verified, timestamp)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        `evt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        teamId,
        createdById,
        id,
        'TASK_CREATED',
        `Assigned task: "${title.trim().slice(0, 40)}"`,
        `Priority: ${priority}, Est: ${estimatedHours}h`,
        0.5,
        true,
        now,
      ]
    );

    // Notify assigned teammate in their notification bar & dashboard
    if (assignedToId) {
      const [teamProjRes, creatorRes] = await Promise.all([
        supabaseQuery(
          `SELECT t.name as "teamName", p.id as "projectId", p.title as "projectTitle"
           FROM "Team" t
           LEFT JOIN "Project" p ON t."projectId" = p.id
           WHERE t.id = $1 LIMIT 1`,
          [teamId]
        ),
        supabaseQuery('SELECT id, name FROM "User" WHERE id = $1 LIMIT 1', [createdById]),
      ]);
      const tp = teamProjRes.rows[0] || {};
      const creatorName = creatorRes.rows[0]?.name || 'A teammate';

      await this.createNotification({
        userId: assignedToId,
        title: `Work Assigned: "${title.trim()}"`,
        message: `${creatorName} assigned this ${priority} priority task to you in ${tp.projectTitle || tp.teamName || 'your project'}.`,
        type: 'TASK_ASSIGNED',
        link: `/teams/${teamId}/tasks`,
        data: {
          taskId: id,
          teamId,
          teamName: tp.teamName,
          projectId: tp.projectId,
          projectTitle: tp.projectTitle,
          assignerId: createdById,
          assignerName: creatorName,
          priority,
          estimatedHours: Number(estimatedHours),
        },
      });
    }

    return res.rows[0];
  },

  async updateTaskStatus(taskId, newStatus, userId, blockerText = null, statusNote = null) {
    const now = new Date();
    const existingRes = await supabaseQuery('SELECT * FROM "Task" WHERE id = $1 LIMIT 1', [taskId]);
    if (existingRes.rows.length === 0) throw new Error('Task not found');
    const existingTask = existingRes.rows[0];

    const blocker = blockerText !== null ? blockerText : existingTask.blockerDescription;
    const res = await supabaseQuery(
      'UPDATE "Task" SET status = $1, "blockerDescription" = $2, "updatedAt" = $3 WHERE id = $4 RETURNING *',
      [newStatus, blocker, now, taskId]
    );

    const cleanNote = typeof statusNote === 'string' ? statusNote.trim() : '';
    const statusChanged = existingTask.status !== newStatus;

    if (statusChanged || cleanNote) {
      const statusLabelMap = {
        TODO: 'To Do',
        IN_PROGRESS: 'In Progress',
        IN_REVIEW: 'In Review',
        COMPLETED: 'Completed',
      };
      const statusLabel = statusLabelMap[newStatus] || newStatus;
      const weight = newStatus === 'COMPLETED' ? 1.5 : newStatus === 'IN_REVIEW' ? 1.0 : 0.5;
      const eventType = newStatus === 'COMPLETED'
        ? 'TASK_COMPLETED'
        : newStatus === 'IN_REVIEW'
          ? 'TASK_IN_REVIEW'
          : 'TASK_PROGRESS';

      const eventTitle = newStatus === 'COMPLETED'
        ? `Completed "${existingTask.title.trim().slice(0, 42)}"`
        : `${statusLabel}: "${existingTask.title.trim().slice(0, 42)}"`;
      const eventDetails = cleanNote || `Moved task status from ${existingTask.status} to ${statusLabel}`;

      await supabaseQuery(
        `INSERT INTO "ContributionEvent" (id, "teamId", "userId", "taskId", "eventType", title, details, weight, verified, timestamp)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          `evt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          existingTask.teamId,
          userId || existingTask.assignedToId,
          taskId,
          eventType,
          eventTitle,
          eventDetails,
          weight,
          true,
          now,
        ]
      );

      // Notify task assigner if a different teammate submitted status/work update
      if (existingTask.createdById && existingTask.createdById !== userId) {
        const actorRes = await supabaseQuery('SELECT name FROM "User" WHERE id = $1 LIMIT 1', [userId]);
        const actorName = actorRes.rows[0]?.name || 'Teammate';
        await this.createNotification({
          userId: existingTask.createdById,
          title: `${actorName} updated "${existingTask.title.trim()}"`,
          message: cleanNote
            ? `Status: ${statusLabel} — "${cleanNote}"`
            : `Task status changed to ${statusLabel}.`,
          type: 'TASK_STATUS_UPDATED',
          link: `/teams/${existingTask.teamId}`,
          data: {
            taskId,
            teamId: existingTask.teamId,
            status: newStatus,
            statusNote: cleanNote,
            actorId: userId,
            actorName,
          },
        });
      }
    }

    return res.rows[0];
  },

  // --- DELIVERABLES & REVIEWS ---
  async createDeliverable({ taskId, teamId, title, fileUrlOrLink, notes, submittedById }) {
    const id = `deliv-${Date.now()}`;
    const now = new Date();
    const res = await supabaseQuery(
      `INSERT INTO "Deliverable" (id, "taskId", "teamId", title, "fileUrlOrLink", notes, status, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [id, taskId, teamId, title, fileUrlOrLink, notes || '', 'SUBMITTED', now, now]
    );

    await supabaseQuery('UPDATE "Task" SET status = $1, "updatedAt" = $2 WHERE id = $3', ['IN_REVIEW', now, taskId]);

    await supabaseQuery(
      `INSERT INTO "ContributionEvent" (id, "teamId", "userId", "taskId", "eventType", title, details, weight, verified, timestamp)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        `evt-${Date.now()}`,
        teamId,
        submittedById,
        taskId,
        'DELIVERABLE_SUBMITTED',
        `Submitted deliverable: "${title.slice(0, 30)}"`,
        notes ? notes.slice(0, 60) : 'Artifact ready for review',
        1.0,
        true,
        now,
      ]
    );

    return res.rows[0];
  },

  async createReview({ deliverableId, reviewerId, decision, comments, score }) {
    const id = `rev-${Date.now()}`;
    const now = new Date();
    const res = await supabaseQuery(
      `INSERT INTO "Review" (id, "deliverableId", "reviewerId", decision, comments, score, "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [id, deliverableId, reviewerId, decision, comments, score ? Number(score) : null, now]
    );

    const delivRes = await supabaseQuery('SELECT * FROM "Deliverable" WHERE id = $1 LIMIT 1', [deliverableId]);
    const deliv = delivRes.rows[0];
    const newStatus = decision === 'APPROVED' ? 'APPROVED' : 'CHANGES_REQUESTED';

    await supabaseQuery('UPDATE "Deliverable" SET status = $1, "updatedAt" = $2 WHERE id = $3', [newStatus, now, deliverableId]);

    if (deliv?.taskId) {
      const taskStatus = decision === 'APPROVED' ? 'COMPLETED' : 'IN_PROGRESS';
      await supabaseQuery('UPDATE "Task" SET status = $1, "updatedAt" = $2 WHERE id = $3', [taskStatus, now, deliv.taskId]);
    }

    if (deliv) {
      await supabaseQuery(
        `INSERT INTO "ContributionEvent" (id, "teamId", "userId", "taskId", "eventType", title, details, weight, verified, timestamp)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          `evt-${Date.now()}`,
          deliv.teamId,
          reviewerId,
          deliv.taskId,
          'REVIEW_COMPLETED',
          `Reviewed deliverable: "${decision}"`,
          comments ? comments.slice(0, 60) : 'Evaluated milestone code',
          1.0,
          true,
          now,
        ]
      );
    }

    return res.rows[0];
  },

  // --- DISPUTES ---
  async createDispute({ teamId, reportedById, title, reason, requestedCorrection }) {
    const id = `disp-${Date.now()}`;
    const now = new Date();
    const res = await supabaseQuery(
      `INSERT INTO "ContributionDispute" (id, "teamId", "reportedById", title, reason, "requestedCorrection", status, "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [id, teamId, reportedById, title, reason, requestedCorrection, 'OPEN', now]
    );
    return res.rows[0];
  },

  async resolveDispute(disputeId, { resolutionNotes, resolvedById, status = 'RESOLVED' }) {
    const now = new Date();
    const res = await supabaseQuery(
      `UPDATE "ContributionDispute" 
       SET status = $1, "resolutionNotes" = $2, "resolvedById" = $3, "resolvedAt" = $4
       WHERE id = $5
       RETURNING *`,
      [status, resolutionNotes, resolvedById, now, disputeId]
    );
    return res.rows[0];
  },

  // --- PEER FEEDBACK ---
  async createPeerFeedback({ teamId, fromUserId, toUserId, rating, strengths, improvements, anonymous = false }) {
    const id = `fb-${Date.now()}`;
    const now = new Date();
    const res = await supabaseQuery(
      `INSERT INTO "PeerFeedback" (id, "teamId", "fromUserId", "toUserId", rating, strengths, improvements, anonymous, "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [id, teamId, fromUserId, toUserId, Number(rating), strengths, improvements, anonymous, now]
    );
    return res.rows[0];
  },

  // --- NOTIFICATIONS ---
  async getUserNotifications(userId) {
    const res = await supabaseQuery(
      'SELECT * FROM "Notification" WHERE "userId" = $1 ORDER BY "createdAt" DESC LIMIT 40',
      [userId]
    );

    const notifications = res.rows.map(n => {
      let data = null;
      if (n.data) {
        try {
          data = JSON.parse(n.data);
        } catch {
          data = null;
        }
      }
      return {
        id: n.id,
        userId: n.userId,
        title: n.title,
        message: n.message,
        type: n.type,
        link: n.link,
        read: n.read,
        createdAt: n.createdAt,
        data,
      };
    });

    const unreadCount = notifications.filter(n => !n.read).length;
    const pendingRequestsCount = notifications.filter(
      n => (n.type === 'JOIN_REQUEST' || n.type === 'PROJECT_INVITATION') && n.data?.status === 'PENDING'
    ).length;

    return { notifications, unreadCount, pendingRequestsCount };
  },

  async createNotification({ userId, title, message, type = 'GENERAL', link = null, data = null }) {
    const id = `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const res = await supabaseQuery(
      `INSERT INTO "Notification" (id, "userId", title, message, type, link, data, read, "createdAt") 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) 
       RETURNING *`,
      [id, userId, title, message, type, link, data ? JSON.stringify(data) : null, false, new Date()]
    );
    return res.rows[0];
  },

  async markNotificationRead(id) {
    await supabaseQuery('UPDATE "Notification" SET read = true WHERE id = $1', [id]);
  },

  async markAllNotificationsRead(userId) {
    await supabaseQuery('UPDATE "Notification" SET read = true WHERE "userId" = $1', [userId]);
  },

  // --- DASHBOARD AGGREGATION ---
  async getUserDashboard(userId) {
    // 1. Teams user belongs to (plus fallback if user owns project)
    const memTeamsRes = await supabaseQuery(
      `SELECT DISTINCT t.id, t.name, t.status, t."projectId",
              p.title as "projectTitle", p.category as "projectCategory", p."expectedTeamSize"
       FROM "Team" t
       JOIN "Project" p ON t."projectId" = p.id
       LEFT JOIN "TeamMembership" tm ON t.id = tm."teamId"
       WHERE tm."userId" = $1 OR p."ownerId" = $1`,
      [userId]
    );
    const userTeams = memTeamsRes.rows;
    const teamIds = userTeams.map(t => t.id);

    // 2. Tasks assigned directly to this user
    const assignedTasksRes = await supabaseQuery(
      `SELECT tk.*, t.name as "teamName", p.id as "projectId", p.title as "projectTitle",
              u.name as "createdByName", u."avatarUrl" as "createdByAvatar"
       FROM "Task" tk
       JOIN "Team" t ON tk."teamId" = t.id
       JOIN "Project" p ON t."projectId" = p.id
       LEFT JOIN "User" u ON tk."createdById" = u.id
       WHERE tk."assignedToId" = $1
       ORDER BY
         CASE tk.status
           WHEN 'TODO' THEN 1
           WHEN 'IN_PROGRESS' THEN 2
           WHEN 'IN_REVIEW' THEN 3
           ELSE 4
         END,
         tk."updatedAt" DESC,
         tk."createdAt" DESC`,
      [userId]
    );

    // 3. Contribution history across user's teams OR authored by user
    let contributionHistory = [];
    if (teamIds.length > 0) {
      const contribRes = await supabaseQuery(
        `SELECT ce.*, u.name as "userName", u."avatarUrl" as "userAvatarUrl",
                t.name as "teamName", p.id as "projectId", p.title as "projectTitle"
         FROM "ContributionEvent" ce
         LEFT JOIN "User" u ON ce."userId" = u.id
         LEFT JOIN "Team" t ON ce."teamId" = t.id
         LEFT JOIN "Project" p ON t."projectId" = p.id
         WHERE ce."teamId" = ANY($1::text[]) OR ce."userId" = $2
         ORDER BY ce.timestamp DESC
         LIMIT 30`,
        [teamIds, userId]
      );
      contributionHistory = contribRes.rows;
    } else {
      const contribRes = await supabaseQuery(
        `SELECT ce.*, u.name as "userName", u."avatarUrl" as "userAvatarUrl",
                t.name as "teamName", p.id as "projectId", p.title as "projectTitle"
         FROM "ContributionEvent" ce
         LEFT JOIN "User" u ON ce."userId" = u.id
         LEFT JOIN "Team" t ON ce."teamId" = t.id
         LEFT JOIN "Project" p ON t."projectId" = p.id
         WHERE ce."userId" = $1
         ORDER BY ce.timestamp DESC
         LIMIT 30`,
        [userId]
      );
      contributionHistory = contribRes.rows;
    }

    const formattedContributions = contributionHistory.map(ce => ({
      ...ce,
      user: ce.userId ? { id: ce.userId, name: ce.userName, avatarUrl: ce.userAvatarUrl } : null,
    }));

    const myContributionPoints = formattedContributions
      .filter(c => c.userId === userId)
      .reduce((sum, c) => sum + Number(c.weight || 0), 0);

    return {
      teams: userTeams,
      assignedTasks: assignedTasksRes.rows,
      latestContribution: formattedContributions[0] || null,
      contributionHistory: formattedContributions,
      myContributionPoints: Number(myContributionPoints.toFixed(1)),
    };
  },

  // --- ADMIN / TEAM OWNER PROJECT HISTORY ---
  async getAdminProjectsHistory() {
    const [projRes, teamRes, memRes] = await Promise.all([
      supabaseQuery(
        `SELECT p.*, u.name as "ownerName", u.email as "ownerEmail", u."avatarUrl" as "ownerAvatarUrl"
         FROM "Project" p
         LEFT JOIN "User" u ON p."ownerId" = u.id
         ORDER BY p."createdAt" DESC`
      ),
      supabaseQuery('SELECT id, name, "projectId", status, "createdAt" FROM "Team"'),
      supabaseQuery(
        `SELECT tm.id, tm."teamId", tm."userId", tm.role, tm."joinedAt",
                u.name as "userName", u.email as "userEmail", u.role as "userRole", u."avatarUrl"
         FROM "TeamMembership" tm
         JOIN "User" u ON tm."userId" = u.id
         ORDER BY tm."joinedAt" ASC`
      ),
    ]);

    const [taskRes, contribRes] = await Promise.all([
      supabaseQuery(
        'SELECT id, "teamId", title, status, "assignedToId", priority, "dueDate", "updatedAt" FROM "Task"'
      ),
      supabaseQuery(
        `SELECT ce.id, ce."teamId", ce."userId", ce."taskId", ce."eventType", ce.title, ce.details, ce.weight, ce.timestamp,
                u.name as "userName", u.email as "userEmail", u."avatarUrl" as "userAvatarUrl"
         FROM "ContributionEvent" ce
         LEFT JOIN "User" u ON ce."userId" = u.id
         ORDER BY ce.timestamp DESC`
      ),
    ]);

    return buildProjectHistoryOverview({
      projects: projRes.rows,
      teams: teamRes.rows,
      memberships: memRes.rows,
      tasks: taskRes.rows,
      contributions: contribRes.rows,
    });
  },

  // --- AUDIT LOG ---
  async logAudit({ userId = null, action, entityType, entityId = null, details = null, ipAddress = null }) {
    const id = `audit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    await supabaseQuery(
      `INSERT INTO "AuditLog" (id, "userId", action, "entityType", "entityId", details, "ipAddress", "createdAt") 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, userId, action, entityType, entityId, details, ipAddress, new Date()]
    );
  },
};

export default supabaseDb;

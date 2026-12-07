/**
 * TeamSync AI - Unified Data Access & Dual Persistence Layer
 * 
 * Supports both PostgreSQL via Prisma and a resilient JSON fallback storage.
 * - When DATABASE_URL is provided, seamlessly reads and writes through PostgreSQL with Prisma ORM.
 * - In serverless environments (like Vercel read-only filesystem) without DATABASE_URL,
 *   safely reads bundled seed data and writes mutations to /tmp with non-blocking memory fallback,
 *   ensuring zero EROFS Internal Server Errors.
 * - Audit logging failures are non-blocking and never break authentication or mutations.
 */

import fs from 'fs';
import path from 'path';
import { supabaseDb } from '../lib/supabase-client.js';
import { supabaseQuery } from '../lib/supabase-db.js';
import { buildProjectHistoryOverview } from '../lib/project-history.js';
import {
  SYNTHETIC_SKILLS,
  SYNTHETIC_STUDENTS,
  SYNTHETIC_PROJECTS,
  SYNTHETIC_TEAMS,
  SYNTHETIC_TASKS,
  SYNTHETIC_DELIVERABLES,
  SYNTHETIC_REVIEWS,
  SYNTHETIC_CONTRIBUTIONS,
  SYNTHETIC_DISPUTES,
  SYNTHETIC_PEER_FEEDBACK,
  DEMO_PASSWORD_HASH,
} from '../lib/syntheticData.js';

// Determine writable data locations
const BUNDLED_DATA_DIR = path.join(process.cwd(), 'data');
const BUNDLED_DATA_FILE = path.join(BUNDLED_DATA_DIR, 'teamsync-data.json');

// In serverless / read-only filesystems (like Vercel), /tmp is the writable storage
const TMP_DATA_DIR = '/tmp';
const TMP_DATA_FILE = path.join(TMP_DATA_DIR, 'teamsync-data.json');

// In-memory runtime cache ensuring state persistence in runtime memory even if all file writes fail
let memoryStore = null;

export function isPrismaAvailable() {
  return false; // Deprecated: Database shifted directly to Supabase
}

export function isSupabaseAvailable() {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim() !== '');
}

/**
 * Builds the canonical initial dataset from synthetic records
 */
function createInitialDataset() {
  return {
    skills: [...SYNTHETIC_SKILLS],
    users: SYNTHETIC_STUDENTS.map(s => ({
      id: s.id,
      email: s.email,
      name: s.name,
      role: s.role,
      avatarUrl: s.avatarUrl,
      passwordHash: DEMO_PASSWORD_HASH,
      createdAt: new Date().toISOString(),
    })),
    profiles: SYNTHETIC_STUDENTS.map(s => ({
      id: `prof-${s.id}`,
      userId: s.id,
      ...s.profile,
      createdAt: new Date().toISOString(),
    })),
    userSkills: SYNTHETIC_STUDENTS.flatMap(s =>
      s.skills.map(sk => ({
        id: `usk-${s.id}-${sk.skillId}`,
        userId: s.id,
        skillId: sk.skillId,
        proficiencyLevel: sk.level,
        verified: true,
      }))
    ),
    availabilitySlots: SYNTHETIC_STUDENTS.flatMap(s =>
      s.availability.map((av, idx) => ({
        id: `av-${s.id}-${idx}`,
        userId: s.id,
        dayOfWeek: av.dayOfWeek,
        startHour: av.startHour,
        endHour: av.endHour,
      }))
    ),
    projects: [...SYNTHETIC_PROJECTS],
    teams: [...SYNTHETIC_TEAMS],
    tasks: [...SYNTHETIC_TASKS],
    deliverables: [...SYNTHETIC_DELIVERABLES],
    reviews: [...SYNTHETIC_REVIEWS],
    contributions: [...SYNTHETIC_CONTRIBUTIONS],
    disputes: [...SYNTHETIC_DISPUTES],
    peerFeedback: [...SYNTHETIC_PEER_FEEDBACK],
    auditLogs: [],
    notifications: [],
    joinRequests: [],
  };
}

/**
 * Reads data with fallback hierarchy:
 * 1. Runtime memoryStore if already populated
 * 2. /tmp/teamsync-data.json (if previously written in serverless invocation)
 * 3. ./data/teamsync-data.json (bundled repo snapshot)
 * 4. Fresh initial dataset generated in-memory
 */
function readData() {
  if (memoryStore) {
    return memoryStore;
  }

  // Try reading from /tmp first (persisted during container lifetime)
  if (fs.existsSync(TMP_DATA_FILE)) {
    try {
      const raw = fs.readFileSync(TMP_DATA_FILE, 'utf-8');
      memoryStore = JSON.parse(raw);
      return memoryStore;
    } catch {
      // Fall through if corrupted
    }
  }

  // Try reading from bundled project file
  if (fs.existsSync(BUNDLED_DATA_FILE)) {
    try {
      const raw = fs.readFileSync(BUNDLED_DATA_FILE, 'utf-8');
      memoryStore = JSON.parse(raw);
      return memoryStore;
    } catch (err) {
      console.warn('Failed to parse bundled data file, falling back to synthetic dataset:', err.message);
    }
  }

  // Fallback to fresh initial dataset
  memoryStore = createInitialDataset();
  return memoryStore;
}

/**
 * Writes data with resilient fallback:
 * 1. Always updates memoryStore first
 * 2. Tries writing to ./data/teamsync-data.json
 * 3. If that fails (e.g. EROFS on Vercel), writes to /tmp/teamsync-data.json
 * 4. Silently handles any unexpected filesystem write errors without throwing
 */
function writeData(data) {
  memoryStore = data;

  // Try writing to primary project data dir
  try {
    if (!fs.existsSync(BUNDLED_DATA_DIR)) {
      fs.mkdirSync(BUNDLED_DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(BUNDLED_DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
    return;
  } catch (primaryErr) {
    // Expected on read-only environments like Vercel (EROFS)
  }

  // Fallback to writing in /tmp
  try {
    fs.writeFileSync(TMP_DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (tmpErr) {
    // In-memory store remains updated, log non-fatal warning
    console.warn('Filesystem write unavailable. Mutation preserved in-memory:', tmpErr.message);
  }
}

// ---------------- USER & AUTH OPERATIONS ----------------

export async function findUserByEmail(email) {
  const cleanEmail = email.toLowerCase().trim();

  if (isSupabaseAvailable()) {
    try {
      const user = await supabaseDb.findUserByEmail(cleanEmail);
      if (user) return user;
    } catch (dbErr) {
      console.warn('Supabase findUserByEmail query failed, falling back to store:', dbErr.message);
    }
  }

  const data = readData();
  const user = data.users.find(u => u.email.toLowerCase() === cleanEmail);
  if (!user) return null;
  return attachUserRelations(user, data);
}

export async function findUserById(id) {
  if (isSupabaseAvailable()) {
    try {
      const user = await supabaseDb.findUserById(id);
      if (user) return user;
    } catch (dbErr) {
      console.warn('Supabase findUserById query failed, falling back to store:', dbErr.message);
    }
  }

  const data = readData();
  const user = data.users.find(u => u.id === id);
  if (!user) return null;
  return attachUserRelations(user, data);
}

function formatPrismaUser(user) {
  let profile = user.studentProfile;
  if (profile) {
    try {
      if (typeof profile.interests === 'string') {
        profile = { ...profile, interests: JSON.parse(profile.interests) };
      }
      if (typeof profile.preferredRoles === 'string') {
        profile = { ...profile, preferredRoles: JSON.parse(profile.preferredRoles) };
      }
    } catch {}
  }

  return {
    ...user,
    studentProfile: profile,
    userSkills: (user.userSkills || []).map(us => ({
      ...us,
      skill: us.skill || { id: us.skillId, name: us.skillId },
    })),
    availabilitySlots: user.availabilitySlots || [],
  };
}

function attachUserRelations(user, data) {
  const profile = data.profiles.find(p => p.userId === user.id);
  const uSkills = data.userSkills.filter(us => us.userId === user.id).map(us => {
    const skillObj = data.skills.find(s => s.id === us.skillId);
    return {
      ...us,
      skill: skillObj || { id: us.skillId, name: us.skillId },
    };
  });
  const availability = data.availabilitySlots.filter(av => av.userId === user.id);

  return {
    ...user,
    studentProfile: profile || null,
    userSkills: uSkills,
    availabilitySlots: availability,
  };
}

export async function createUser({ email, passwordHash, name, role = 'STUDENT', department = 'Computer Science', academicYear = 3 }) {
  const cleanEmail = email.toLowerCase().trim();

  if (isSupabaseAvailable()) {
    try {
      const existing = await supabaseDb.findUserByEmail(cleanEmail);
      if (existing) {
        throw new Error('User with this email already exists');
      }

      return await supabaseDb.createUser({
        email: cleanEmail,
        passwordHash,
        name,
        role,
        department,
        academicYear,
        avatarUrl: null,
      });
    } catch (dbErr) {
      if (dbErr.message.includes('already exists')) throw dbErr;
      // On Vercel/production with DATABASE_URL configured, never silently write registrations
      // to ephemeral /tmp storage because separate /api/auth/login lambdas cannot read it.
      if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
        throw new Error(`Unable to save account to database: ${dbErr.message}`);
      }
      console.warn('Supabase createUser failed, falling back to local store:', dbErr.message);
    }
  } else if (process.env.VERCEL) {
    throw new Error('Database is not configured (missing DATABASE_URL in Vercel Environment Variables).');
  }

  const data = readData();
  const existing = data.users.find(u => u.email.toLowerCase() === cleanEmail);
  if (existing) {
    throw new Error('User with this email already exists');
  }

  const id = `usr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const newUser = {
    id,
    email: cleanEmail,
    passwordHash,
    name,
    role,
    avatarUrl: null,
    createdAt: new Date().toISOString(),
  };

  const newProfile = {
    id: `prof-${id}`,
    userId: id,
    department,
    academicYear: Number(academicYear),
    interests: JSON.stringify(['Web Development', 'Software Engineering']),
    preferredRoles: JSON.stringify(['Full-Stack Developer']),
    weeklyAvailabilityHours: 18,
    learningGoals: 'Collaborate effectively and build robust projects',
    currentCommitments: 'Full-time study',
    workloadCapacity: 20,
    bio: `${name} is an active student in ${department}.`,
    createdAt: new Date().toISOString(),
  };

  data.users.push(newUser);
  data.profiles.push(newProfile);
  writeData(data);

  return attachUserRelations(newUser, data);
}

export async function updateUserProfile(userId, updates) {
  if (isSupabaseAvailable()) {
    try {
      const updated = await supabaseDb.updateUserProfile(userId, updates);
      if (updated) return updated;
    } catch (dbErr) {
      console.warn('Supabase updateUserProfile failed, falling back to local store:', dbErr.message);
    }
  }

  const data = readData();
  const userIndex = data.users.findIndex(u => u.id === userId);
  if (userIndex === -1) throw new Error('User not found');

  if (updates.name) data.users[userIndex].name = updates.name;
  if (updates.avatarUrl !== undefined) data.users[userIndex].avatarUrl = updates.avatarUrl;

  let profIndex = data.profiles.findIndex(p => p.userId === userId);
  if (profIndex === -1) {
    data.profiles.push({
      id: `prof-${userId}`,
      userId,
      ...updates,
      createdAt: new Date().toISOString(),
    });
  } else {
    data.profiles[profIndex] = {
      ...data.profiles[profIndex],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
  }

  // Update skills if provided
  if (updates.skills && Array.isArray(updates.skills)) {
    data.userSkills = data.userSkills.filter(us => us.userId !== userId);
    for (const sk of updates.skills) {
      data.userSkills.push({
        id: `usk-${userId}-${sk.skillId}`,
        userId,
        skillId: sk.skillId,
        proficiencyLevel: Number(sk.level || 3),
        verified: true,
      });
    }
  }

  // Update availability slots if provided
  if (updates.availability && Array.isArray(updates.availability)) {
    data.availabilitySlots = data.availabilitySlots.filter(av => av.userId !== userId);
    updates.availability.forEach((slot, idx) => {
      data.availabilitySlots.push({
        id: `av-${userId}-${idx}`,
        userId,
        dayOfWeek: Number(slot.dayOfWeek),
        startHour: Number(slot.startHour),
        endHour: Number(slot.endHour),
      });
    });
  }

  writeData(data);
  return attachUserRelations(data.users[userIndex], data);
}

// ---------------- SKILLS ----------------

export async function getAllSkills() {
  if (isSupabaseAvailable()) {
    try {
      const skills = await supabaseDb.getAllSkills();
      if (skills && skills.length > 0) return skills;
    } catch (dbErr) {
      console.warn('Supabase getAllSkills failed, falling back to local store:', dbErr.message);
    }
  }

  const data = readData();
  return data.skills;
}

// ---------------- CANDIDATE POOL FOR MATCHING ----------------

export async function getAllStudentCandidates() {
  if (isSupabaseAvailable()) {
    try {
      const users = await supabaseDb.getAllUsers();
      if (users && users.length > 0) {
        return users;
      }
    } catch (dbErr) {
      console.warn('Supabase getAllStudentCandidates failed, falling back to local store:', dbErr.message);
    }
  }

  const data = readData();
  return data.users.map(u => attachUserRelations(u, data));
}

// ---------------- PROJECTS ----------------

export async function getAllProjects() {
  if (isSupabaseAvailable()) {
    try {
      const projects = await supabaseDb.getProjects();
      if (projects && projects.length > 0) {
        return projects;
      }
    } catch (dbErr) {
      console.warn('Supabase getAllProjects failed, falling back to local store:', dbErr.message);
    }
  }

  const data = readData();
  const seenIds = new Set();
  return data.projects
    .filter(p => {
      if (!p || !p.id || seenIds.has(p.id)) return false;
      seenIds.add(p.id);
      return true;
    })
    .map(p => {
    const owner = data.users.find(u => u.id === p.ownerId);
    const requirements = (p.requirements || []).map(r => {
      const skill = data.skills.find(s => s.id === r.skillId);
      return {
        ...r,
        skill: skill || { id: r.skillId, name: r.skillId },
      };
    });
    const teams = data.teams.filter(t => t.projectId === p.id);
    return {
      ...p,
      owner: owner ? { id: owner.id, name: owner.name, email: owner.email } : null,
      requirements,
      teamCount: teams.length,
    };
  });
}

export async function getProjectById(id) {
  if (isSupabaseAvailable()) {
    try {
      const project = await supabaseDb.getProjectById(id);
      if (project) return project;
    } catch (dbErr) {
      console.warn('Supabase getProjectById failed, falling back to local store:', dbErr.message);
    }
  }

  const data = readData();
  const project = data.projects.find(p => p.id === id);
  if (!project) return null;

  const owner = data.users.find(u => u.id === project.ownerId);
  const requirements = (project.requirements || []).map(r => {
    const skill = data.skills.find(s => s.id === r.skillId);
    return {
      ...r,
      skill: skill || { id: r.skillId, name: r.skillId },
    };
  });
  const teams = data.teams.filter(t => t.projectId === project.id).map(t => {
    const members = (t.memberships || []).map(m => {
      const u = data.users.find(user => user.id === m.userId);
      return {
        ...m,
        user: u ? attachUserRelations(u, data) : null,
      };
    });
    return { ...t, members };
  });

  return {
    ...project,
    owner: owner ? { id: owner.id, name: owner.name, email: owner.email } : null,
    requirements,
    teams,
  };
}

export async function createProject({
  title,
  description,
  category,
  expectedTeamSize = 4,
  weeklyMeetingHours = 4,
  workloadHours = 60,
  deadline,
  ownerId,
  requirements = [],
  milestones = [],
}) {
  const defaultMilestones = milestones.length > 0 ? milestones : [
    { id: 'm1', title: 'Phase 1: Project Setup & Research', completed: false },
    { id: 'm2', title: 'Phase 2: Core Architecture & Prototype', completed: false },
    { id: 'm3', title: 'Phase 3: Implementation & Review', completed: false },
    { id: 'm4', title: 'Phase 4: Final Testing & Submission', completed: false },
  ];

  if (isSupabaseAvailable()) {
    try {
      const created = await supabaseDb.createProject({
        title,
        description,
        category: category || 'Web Development',
        expectedTeamSize: Number(expectedTeamSize),
        weeklyMeetingHours: Number(weeklyMeetingHours),
        workloadHours: Number(workloadHours),
        deadline: deadline ? new Date(deadline) : new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
        ownerId,
        requirements,
        milestones: defaultMilestones,
      });
      if (created) return created;
    } catch (dbErr) {
      console.warn('Supabase createProject failed, falling back to local store:', dbErr.message);
    }
  }

  const data = readData();
  const suffix = Math.random().toString(36).substring(2, 6);
  const id = `proj-${Date.now()}-${suffix}`;
  const newProject = {
    id,
    title,
    description,
    category: category || 'Web Development',
    expectedTeamSize: Number(expectedTeamSize),
    weeklyMeetingHours: Number(weeklyMeetingHours),
    workloadHours: Number(workloadHours),
    deadline: deadline || new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString(),
    status: 'RECRUITING',
    ownerId,
    requirements,
    milestones: defaultMilestones,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  data.projects.unshift(newProject);

  // Automatically instantiate a default team for this project with the creator as Lead
  const teamId = `team-${Date.now()}-${suffix}`;
  const newTeam = {
    id: teamId,
    name: `${title.slice(0, 24)} Team`,
    projectId: id,
    status: 'ACTIVE',
    memberships: [
      { userId: ownerId, role: 'PROJECT_LEAD', joinedAt: new Date().toISOString() },
    ],
  };
  data.teams.push(newTeam);

  writeData(data);
  return getProjectById(id);
}

// ---------------- TEAMS ----------------

export async function getTeamById(id) {
  if (isSupabaseAvailable()) {
    try {
      const team = await supabaseDb.getTeamById(id);
      if (team) return team;
    } catch (dbErr) {
      console.warn('Supabase getTeamById failed, falling back to local store:', dbErr.message);
    }
  }

  const data = readData();
  const team = data.teams.find(t => t.id === id);
  if (!team) return null;

  const project = await getProjectById(team.projectId);
  const members = (team.memberships || []).map(m => {
    const user = data.users.find(u => u.id === m.userId);
    return {
      ...m,
      user: user ? attachUserRelations(user, data) : null,
    };
  });

  const tasks = data.tasks.filter(t => t.teamId === team.id).map(t => {
    const assignee = data.users.find(u => u.id === t.assignedToId);
    return {
      ...t,
      assignedTo: assignee ? { id: assignee.id, name: assignee.name, avatarUrl: assignee.avatarUrl } : null,
    };
  });

  const deliverables = data.deliverables.filter(d => d.teamId === team.id).map(d => {
    const submitter = data.users.find(u => u.id === d.submittedById);
    const reviews = data.reviews.filter(r => r.deliverableId === d.id).map(r => {
      const reviewer = data.users.find(u => u.id === r.reviewerId);
      return {
        ...r,
        reviewer: reviewer ? { id: reviewer.id, name: reviewer.name } : null,
      };
    });
    return {
      ...d,
      submittedBy: submitter ? { id: submitter.id, name: submitter.name } : null,
      reviews,
    };
  });

  const contributions = data.contributions.filter(c => c.teamId === team.id).map(c => {
    const user = data.users.find(u => u.id === c.userId);
    return {
      ...c,
      user: user ? { id: user.id, name: user.name } : null,
    };
  }).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const disputes = data.disputes.filter(d => d.teamId === team.id).map(d => {
    const reporter = data.users.find(u => u.id === d.reportedById);
    const resolver = data.users.find(u => u.id === d.resolvedById);
    return {
      ...d,
      reportedBy: reporter ? { id: reporter.id, name: reporter.name } : null,
      resolvedBy: resolver ? { id: resolver.id, name: resolver.name } : null,
    };
  });

  const peerFeedback = data.peerFeedback.filter(f => f.teamId === team.id).map(f => {
    const fromUser = data.users.find(u => u.id === f.fromUserId);
    const toUser = data.users.find(u => u.id === f.toUserId);
    return {
      ...f,
      fromUser: fromUser ? { id: fromUser.id, name: fromUser.name } : null,
      toUser: toUser ? { id: toUser.id, name: toUser.name } : null,
    };
  });

  return {
    ...team,
    project,
    members,
    tasks,
    deliverables,
    contributions,
    disputes,
    peerFeedback,
  };
}

export async function addTeamMember(teamId, userId, role = 'MEMBER') {
  if (isSupabaseAvailable()) {
    try {
      return await supabaseDb.addTeamMember(teamId, userId, role);
    } catch (dbErr) {
      if (dbErr.message.includes('already a member') || dbErr.message.includes('capacity reached')) {
        throw dbErr;
      }
      console.warn('Supabase addTeamMember failed, falling back to local store:', dbErr.message);
    }
  }

  const data = readData();
  const teamIndex = data.teams.findIndex(t => t.id === teamId);
  if (teamIndex === -1) throw new Error('Team not found');

  const team = data.teams[teamIndex];
  if (!team.memberships) team.memberships = [];

  // Check duplicate
  if (team.memberships.some(m => m.userId === userId)) {
    throw new Error('User is already a member of this team');
  }

  // Check team size limit
  const project = data.projects.find(p => p.id === team.projectId);
  const maxSize = project?.expectedTeamSize || 4;
  if (team.memberships.length >= maxSize) {
    throw new Error(`Team capacity reached (max ${maxSize} members)`);
  }

  team.memberships.push({
    userId,
    role,
    joinedAt: new Date().toISOString(),
  });

  // Log contribution event
  const user = data.users.find(u => u.id === userId);
  data.contributions.push({
    id: `evt-${Date.now()}`,
    teamId,
    userId,
    eventType: 'PEER_HELP',
    title: `${user?.name || 'New member'} joined the team`,
    details: `Role assigned: ${role}`,
    weight: 0.5,
    verified: true,
    timestamp: new Date().toISOString(),
  });

  writeData(data);
  return getTeamById(teamId);
}

// ---------------- TASKS ----------------

export async function createTask({
  teamId,
  title,
  description,
  priority = 'MEDIUM',
  assignedToId,
  createdById,
  dueDate,
  estimatedHours = 4,
  acceptanceCriteria,
}) {
  if (isSupabaseAvailable()) {
    try {
      return await supabaseDb.createTask({
        teamId,
        title,
        description,
        priority,
        assignedToId,
        createdById,
        dueDate,
        estimatedHours,
        acceptanceCriteria,
      });
    } catch (dbErr) {
      console.warn('Supabase createTask failed, falling back to local store:', dbErr.message);
    }
  }

  const data = readData();
  const team = data.teams.find(t => t.id === teamId);
  if (!team) throw new Error('Team not found');

  const id = `task-${Date.now()}`;
  const newTask = {
    id,
    teamId,
    title,
    description,
    status: 'TODO',
    priority,
    assignedToId: assignedToId || null,
    createdById,
    dueDate: dueDate || null,
    estimatedHours: Number(estimatedHours),
    acceptanceCriteria: acceptanceCriteria || 'Deliver code and pass reviews',
    blockerDescription: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  data.tasks.push(newTask);

  // Log contribution event
  data.contributions.push({
    id: `evt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    teamId,
    userId: createdById,
    taskId: id,
    eventType: 'TASK_CREATED',
    title: `Created task: "${title.slice(0, 30)}"`,
    details: `Priority: ${priority}, Estimated: ${estimatedHours}h`,
    weight: 0.5,
    verified: true,
    timestamp: new Date().toISOString(),
  });

  // Notify assigned teammate ("Work For You")
  if (assignedToId && assignedToId !== createdById) {
    if (!data.notifications) data.notifications = [];
    const creator = data.users.find(u => u.id === createdById);
    const project = data.projects.find(p => p.id === team.projectId);
    data.notifications.unshift({
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: assignedToId,
      title: `New Task Assigned: ${title}`,
      message: `${creator?.name || 'A teammate'} assigned "${title}" to you on ${project?.title || team.name} (${priority} priority).`,
      type: 'TASK_ASSIGNED',
      link: `/teams/${teamId}/tasks`,
      data: JSON.stringify({
        taskId: id,
        teamId,
        projectId: project?.id,
        projectTitle: project?.title || team.name,
        priority,
        assignedById: createdById,
        assignedByName: creator?.name || 'Teammate',
      }),
      read: false,
      createdAt: new Date().toISOString(),
    });
  }

  writeData(data);
  return newTask;
}

export async function updateTaskStatus(taskId, newStatus, userId, blockerText = null, statusNote = null) {
  const validStatuses = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED'];
  if (!validStatuses.includes(newStatus)) {
    throw new Error(`Invalid status: ${newStatus}`);
  }

  if (isSupabaseAvailable()) {
    try {
      return await supabaseDb.updateTaskStatus(taskId, newStatus, userId, blockerText, statusNote);
    } catch (dbErr) {
      if (dbErr.message.includes('Task not found')) throw dbErr;
      console.warn('Supabase updateTaskStatus failed, falling back to local store:', dbErr.message);
    }
  }

  const data = readData();
  const taskIndex = data.tasks.findIndex(t => t.id === taskId);
  if (taskIndex === -1) throw new Error('Task not found');

  const oldStatus = data.tasks[taskIndex].status;
  data.tasks[taskIndex].status = newStatus;
  data.tasks[taskIndex].updatedAt = new Date().toISOString();

  if (blockerText !== null) {
    data.tasks[taskIndex].blockerDescription = blockerText;
  }

  const cleanNote = typeof statusNote === 'string' ? statusNote.trim() : '';
  if (oldStatus !== newStatus || cleanNote) {
    const weight = newStatus === 'COMPLETED' ? 1.5 : newStatus === 'IN_REVIEW' ? 1.0 : 0.5;
    data.contributions.push({
      id: `evt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      teamId: data.tasks[taskIndex].teamId,
      userId: userId || data.tasks[taskIndex].assignedToId,
      taskId,
      eventType: newStatus === 'COMPLETED' ? 'TASK_COMPLETED' : 'TASK_PROGRESS',
      title: `${newStatus === 'COMPLETED' ? 'Completed' : 'Updated'}: "${data.tasks[taskIndex].title}"`,
      details: cleanNote || `Moved from ${oldStatus} to ${newStatus}`,
      weight,
      verified: true,
      timestamp: new Date().toISOString(),
    });

    const creatorId = data.tasks[taskIndex].createdById;
    if (creatorId && userId && creatorId !== userId) {
      if (!data.notifications) data.notifications = [];
      const actor = data.users.find(u => u.id === userId);
      data.notifications.unshift({
        id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        userId: creatorId,
        title: `Task Update (${newStatus}): ${data.tasks[taskIndex].title}`,
        message: `${actor?.name || 'Teammate'} updated "${data.tasks[taskIndex].title}" to ${newStatus}${cleanNote ? `: ${cleanNote}` : ''}.`,
        type: 'TASK_STATUS_UPDATED',
        link: `/teams/${data.tasks[taskIndex].teamId}/tasks`,
        data: JSON.stringify({
          taskId,
          teamId: data.tasks[taskIndex].teamId,
          status: newStatus,
          statusNote: cleanNote,
        }),
        read: false,
        createdAt: new Date().toISOString(),
      });
    }
  }

  writeData(data);
  return data.tasks[taskIndex];
}

export async function getUserDashboard(userId) {
  if (isSupabaseAvailable()) {
    try {
      return await supabaseDb.getUserDashboard(userId);
    } catch (dbErr) {
      console.warn('Supabase getUserDashboard failed, falling back to local store:', dbErr.message);
    }
  }

  const data = readData();
  const userTeams = data.teams
    .filter(t => (t.memberships || []).some(m => m.userId === userId))
    .map(t => {
      const proj = data.projects.find(p => p.id === t.projectId);
      return {
        ...t,
        projectTitle: proj?.title || 'Project',
        projectCategory: proj?.category || 'Engineering',
        expectedTeamSize: proj?.expectedTeamSize || 4,
      };
    });
  const teamIds = userTeams.map(t => t.id);

  const assignedTasks = data.tasks
    .filter(t => t.assignedToId === userId)
    .map(t => {
      const tObj = data.teams.find(tm => tm.id === t.teamId);
      const pObj = data.projects.find(p => p.id === tObj?.projectId);
      const creator = data.users.find(u => u.id === t.createdById);
      return {
        ...t,
        teamName: tObj?.name || 'Team',
        projectId: pObj?.id,
        projectTitle: pObj?.title || 'Capstone Project',
        createdByName: creator?.name || 'Teammate',
      };
    });

  const contributionHistory = data.contributions
    .filter(c => teamIds.includes(c.teamId) || c.userId === userId)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .map(c => {
      const u = data.users.find(usr => usr.id === c.userId);
      const tObj = data.teams.find(tm => tm.id === c.teamId);
      const pObj = data.projects.find(p => p.id === tObj?.projectId);
      return {
        ...c,
        userName: u?.name || 'Teammate',
        userAvatarUrl: u?.avatarUrl || null,
        teamName: tObj?.name || 'Team',
        projectTitle: pObj?.title || 'Project',
        user: u ? { id: u.id, name: u.name, avatarUrl: u.avatarUrl } : null,
      };
    });

  const myContributionPoints = contributionHistory
    .filter(c => c.userId === userId)
    .reduce((sum, c) => sum + Number(c.weight || 0), 0);

  return {
    teams: userTeams,
    assignedTasks,
    latestContribution: contributionHistory[0] || null,
    contributionHistory,
    myContributionPoints: Number(myContributionPoints.toFixed(1)),
  };
}

// ---------------- DELIVERABLES & REVIEWS ----------------

export async function submitDeliverable({ teamId, taskId, submittedById, title, fileUrlOrLink, notes }) {
  if (isSupabaseAvailable()) {
    try {
      return await supabaseDb.createDeliverable({ teamId, taskId, submittedById, title, fileUrlOrLink, notes });
    } catch (dbErr) {
      console.warn('Supabase submitDeliverable failed, falling back to local store:', dbErr.message);
    }
  }

  const data = readData();
  const id = `del-${Date.now()}`;
  const newDel = {
    id,
    taskId,
    teamId,
    submittedById,
    title,
    fileUrlOrLink,
    notes: notes || '',
    status: 'SUBMITTED',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  data.deliverables.push(newDel);

  // Update associated task status to IN_REVIEW
  const task = data.tasks.find(t => t.id === taskId);
  if (task) {
    task.status = 'IN_REVIEW';
  }

  // Log contribution event
  data.contributions.push({
    id: `evt-${Date.now()}`,
    teamId,
    userId: submittedById,
    taskId,
    eventType: 'DELIVERABLE_SUBMITTED',
    title: `Submitted deliverable: "${title}"`,
    details: `Link: ${fileUrlOrLink}`,
    weight: 1.2,
    verified: true,
    timestamp: new Date().toISOString(),
  });

  writeData(data);
  return newDel;
}

export async function reviewDeliverable({ deliverableId, reviewerId, decision, comments, score }) {
  if (isSupabaseAvailable()) {
    try {
      const review = await supabaseDb.createReview({ deliverableId, reviewerId, decision, comments, score });
      return { deliverable: { id: deliverableId, status: decision === 'APPROVED' ? 'APPROVED' : 'CHANGES_REQUESTED' }, review };
    } catch (dbErr) {
      if (dbErr.message.includes('Self-approval forbidden') || dbErr.message.includes('Deliverable not found')) {
        throw dbErr;
      }
      console.warn('Supabase reviewDeliverable failed, falling back to local store:', dbErr.message);
    }
  }

  const data = readData();
  const delIndex = data.deliverables.findIndex(d => d.id === deliverableId);
  if (delIndex === -1) throw new Error('Deliverable not found');

  const deliverable = data.deliverables[delIndex];

  // Guardrail: prevent author self-approval
  if (deliverable.submittedById === reviewerId) {
    throw new Error('Self-approval forbidden. Deliverables require an independent peer or reviewer evaluation.');
  }

  const reviewId = `rev-${Date.now()}`;
  const newReview = {
    id: reviewId,
    deliverableId,
    reviewerId,
    decision,
    comments,
    score: score ? Number(score) : null,
    createdAt: new Date().toISOString(),
  };

  data.reviews.push(newReview);
  deliverable.status = decision === 'APPROVED' ? 'APPROVED' : 'CHANGES_REQUESTED';
  deliverable.updatedAt = new Date().toISOString();

  // If approved, complete the task
  const task = data.tasks.find(t => t.id === deliverable.taskId);
  if (task && decision === 'APPROVED') {
    task.status = 'COMPLETED';
  }

  // Log reviewer contribution event
  data.contributions.push({
    id: `evt-${Date.now()}`,
    teamId: deliverable.teamId,
    userId: reviewerId,
    taskId: deliverable.taskId,
    eventType: 'REVIEW_COMPLETED',
    title: `Reviewed deliverable: "${deliverable.title}" (${decision})`,
    details: comments,
    weight: 0.8,
    verified: true,
    timestamp: new Date().toISOString(),
  });

  writeData(data);
  return { deliverable, review: newReview };
}

// ---------------- DISPUTES ----------------

export async function createDispute({ teamId, reportedById, title, reason, requestedCorrection }) {
  if (isSupabaseAvailable()) {
    try {
      return await supabaseDb.createDispute({ teamId, reportedById, title, reason, requestedCorrection });
    } catch (dbErr) {
      console.warn('Supabase createDispute failed, falling back to local store:', dbErr.message);
    }
  }

  const data = readData();
  const id = `disp-${Date.now()}`;
  const newDispute = {
    id,
    teamId,
    reportedById,
    title,
    reason,
    requestedCorrection,
    status: 'OPEN',
    resolutionNotes: null,
    resolvedById: null,
    createdAt: new Date().toISOString(),
    resolvedAt: null,
  };

  data.disputes.push(newDispute);
  writeData(data);
  return newDispute;
}

export async function resolveDispute({ disputeId, resolvedById, resolutionNotes, newStatus = 'RESOLVED' }) {
  if (isSupabaseAvailable()) {
    try {
      return await supabaseDb.resolveDispute(disputeId, { resolutionNotes, resolvedById, status: newStatus });
    } catch (dbErr) {
      console.warn('Supabase resolveDispute failed, falling back to local store:', dbErr.message);
    }
  }

  const data = readData();
  const dispIndex = data.disputes.findIndex(d => d.id === disputeId);
  if (dispIndex === -1) throw new Error('Dispute not found');

  data.disputes[dispIndex].status = newStatus;
  data.disputes[dispIndex].resolutionNotes = resolutionNotes;
  data.disputes[dispIndex].resolvedById = resolvedById;
  data.disputes[dispIndex].resolvedAt = new Date().toISOString();

  writeData(data);
  return data.disputes[dispIndex];
}

// ---------------- PEER FEEDBACK ----------------

export async function submitPeerFeedback({ teamId, fromUserId, toUserId, rating, strengths, improvements, anonymous = false }) {
  if (isSupabaseAvailable()) {
    try {
      return await supabaseDb.createPeerFeedback({ teamId, fromUserId, toUserId, rating, strengths, improvements, anonymous });
    } catch (dbErr) {
      console.warn('Supabase submitPeerFeedback failed, falling back to local store:', dbErr.message);
    }
  }

  const data = readData();
  const id = `fb-${Date.now()}`;
  const feedback = {
    id,
    teamId,
    fromUserId,
    toUserId,
    rating: Number(rating),
    strengths,
    improvements,
    anonymous: Boolean(anonymous),
    createdAt: new Date().toISOString(),
  };

  data.peerFeedback.push(feedback);
  writeData(data);
  return feedback;
}

// ---------------- AUDIT LOGS ----------------

/**
 * Audit log function is completely safe and non-blocking:
 * Never throws, ensuring an audit log failure never breaks auth or mutations.
 */
export async function logAudit({ userId, action, entityType, entityId, details }) {
  try {
    if (isSupabaseAvailable()) {
      try {
        await supabaseDb.logAudit({ userId, action, entityType, entityId, details });
        return;
      } catch (dbErr) {
        // Fall through to memory/file log
      }
    }

    const data = readData();
    const id = `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    data.auditLogs.push({
      id,
      userId: userId || null,
      action,
      entityType,
      entityId: entityId || null,
      details: details || null,
      createdAt: new Date().toISOString(),
    });
    writeData(data);
  } catch (err) {
    // Non-blocking: audit failure must never break execution
    console.warn('Non-blocking audit log record failed:', err.message);
  }
}

// ==========================================
// TEAM JOIN REQUEST & NOTIFICATION SERVICES
// ==========================================

/**
 * Creates a new join request from a user to a team.
 * Validates team existence, capacity, membership status, and prevents duplicate pending requests.
 * Automatically notifies the team owner / project lead.
 */
function isBusinessRuleError(err) {
  return /already|capacity|unauthorized|not found|pending|invalid|must be|only the/i.test(err?.message || '');
}

export async function createJoinRequest({ teamId, userId, message = '' }) {
  if (!teamId || !userId) {
    throw new Error('teamId and userId are required to submit a join request');
  }

  // Helper to resolve requester rich metadata
  const requester = await findUserById(userId);
  if (!requester) {
    throw new Error('Requester user not found');
  }

  if (isSupabaseAvailable()) {
    try {
      return await supabaseDb.createTeamJoinRequest({ teamId, userId, message });
    } catch (err) {
      if (isBusinessRuleError(err)) {
        throw err;
      }
      console.warn('Supabase createTeamJoinRequest failed, falling back to local store:', err.message);
    }
  }

  // Fallback storage
  const data = readData();
  if (!data.joinRequests) data.joinRequests = [];
  if (!data.notifications) data.notifications = [];

  const team = data.teams.find(t => t.id === teamId);
  if (!team) throw new Error('Target team not found');

  if (team.memberships && team.memberships.some(m => m.userId === userId)) {
    throw new Error('You are already an active member of this team');
  }

  const existing = data.joinRequests.find(r => r.teamId === teamId && r.userId === userId && r.status === 'PENDING');
  if (existing) {
    throw new Error('You have already submitted a pending join request to this team');
  }

  const reqId = `req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const joinRequest = {
    id: reqId,
    teamId,
    userId,
    message: message || '',
    status: 'PENDING',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  data.joinRequests.push(joinRequest);

  // Notify team lead / project owner
  const project = data.projects.find(p => p.id === team.projectId);
  const leadMember = team.memberships?.find(m => m.role === 'PROJECT_LEAD' || m.role === 'LEAD');
  const recipientId = leadMember?.userId || project?.ownerId;

  if (recipientId && recipientId !== userId) {
    const notificationData = {
      requestId: joinRequest.id,
      teamId: team.id,
      teamName: team.name,
      projectId: team.projectId,
      projectTitle: project?.title,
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
      createdAt: new Date().toISOString(),
    };

    data.notifications.push({
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: recipientId,
      title: `Join Request: ${team.name}`,
      message: `${requester.name} requested to join ${team.name}`,
      type: 'JOIN_REQUEST',
      link: `/teams/${team.id}`,
      data: JSON.stringify(notificationData),
      read: false,
      createdAt: new Date().toISOString(),
    });
  }

  writeData(data);
  return {
    ...joinRequest,
    teamName: team.name,
    requesterName: requester.name,
  };
}

/**
 * Responds to a join request (Accept or Reject).
 * Verifies authorization: approver must be team lead, project owner, or admin.
 */
export async function respondToJoinRequest({ requestId, approverId, decision }) {
  if (!requestId || !approverId || !decision) {
    throw new Error('requestId, approverId, and decision (ACCEPT or REJECT) are required');
  }

  const normalizedDecision = decision.toUpperCase();
  if (normalizedDecision !== 'ACCEPT' && normalizedDecision !== 'REJECT') {
    throw new Error('Decision must be either ACCEPT or REJECT');
  }

  if (isSupabaseAvailable()) {
    try {
      return await supabaseDb.respondToJoinRequest({ requestId, approverId, decision: normalizedDecision });
    } catch (err) {
      if (isBusinessRuleError(err)) {
        throw err;
      }
      console.warn('Supabase respondToJoinRequest failed, falling back to local store:', err.message);
    }
  }

  // Fallback memory implementation
  const data = readData();
  if (!data.joinRequests) data.joinRequests = [];
  if (!data.notifications) data.notifications = [];

  const req = data.joinRequests.find(r => r.id === requestId);
  if (!req) throw new Error('Join request record not found');

  const team = data.teams.find(t => t.id === req.teamId);
  const project = data.projects.find(p => p.id === team?.projectId);

  if (normalizedDecision === 'ACCEPT') {
    req.status = 'APPROVED';
    req.updatedAt = new Date().toISOString();

    await addTeamMember(req.teamId, req.userId, 'MEMBER');

    data.notifications.push({
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: req.userId,
      title: 'Team Join Request Approved! 🎉',
      message: `Your request to join ${team?.name || 'the team'} has been approved. You are now an active team member.`,
      type: 'JOIN_APPROVED',
      link: `/teams/${req.teamId}`,
      data: JSON.stringify({
        requestId: req.id,
        teamId: req.teamId,
        teamName: team?.name,
        status: 'APPROVED',
      }),
      read: false,
      createdAt: new Date().toISOString(),
    });

    data.notifications.forEach(n => {
      if (n.userId === approverId && n.data && n.data.includes(requestId)) {
        n.read = true;
      }
    });

    writeData(data);
    return {
      success: true,
      status: 'APPROVED',
      request: req,
      team: await getTeamById(req.teamId),
    };
  } else {
    req.status = 'REJECTED';
    req.updatedAt = new Date().toISOString();

    data.notifications.push({
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: req.userId,
      title: 'Team Join Request Declined',
      message: `Your request to join ${team?.name || 'the team'} was declined by the team leadership.`,
      type: 'JOIN_REJECTED',
      link: `/projects`,
      data: JSON.stringify({
        requestId: req.id,
        teamId: req.teamId,
        teamName: team?.name,
        status: 'REJECTED',
      }),
      read: false,
      createdAt: new Date().toISOString(),
    });

    data.notifications.forEach(n => {
      if (n.userId === approverId && n.data && n.data.includes(requestId)) {
        n.read = true;
      }
    });

    writeData(data);
    return {
      success: true,
      status: 'REJECTED',
      request: req,
    };
  }
}

/**
 * Retrieves all notifications for a given user, including rich pending join request details.
 */
export async function getUserNotifications(userId) {
  if (!userId) return { notifications: [], unreadCount: 0, pendingRequestsCount: 0 };

  if (isSupabaseAvailable()) {
    try {
      return await supabaseDb.getUserNotifications(userId);
    } catch (err) {
      console.warn('Error fetching notifications from Supabase:', err.message);
    }
  }

  // Fallback
  const data = readData();
  const userNotifs = (data.notifications || []).filter(n => n.userId === userId);
  userNotifs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const enriched = userNotifs.slice(0, 30).map(n => {
    let parsedData = null;
    if (n.data) {
      try {
        parsedData = JSON.parse(n.data);
      } catch {
        parsedData = null;
      }
    }
    if (n.type === 'JOIN_REQUEST' && parsedData?.requestId) {
      const liveReq = (data.joinRequests || []).find(r => r.id === parsedData.requestId);
      if (liveReq) {
        parsedData.status = liveReq.status;
      }
    }
    return {
      ...n,
      data: parsedData,
    };
  });

  const unreadCount = enriched.filter(n => !n.read).length;
  const pendingRequestsCount = enriched.filter(
    n => (n.type === 'JOIN_REQUEST' || n.type === 'PROJECT_INVITATION') && n.data?.status === 'PENDING'
  ).length;

  return {
    notifications: enriched,
    unreadCount,
    pendingRequestsCount,
  };
}

/**
 * Marks a single notification as read.
 */
export async function markNotificationAsRead(notificationId, userId) {
  if (!notificationId) return;

  if (isSupabaseAvailable()) {
    try {
      await supabaseDb.markNotificationRead(notificationId);
      return;
    } catch {
      // Fall through to fallback
    }
  }

  const data = readData();
  const notif = (data.notifications || []).find(n => n.id === notificationId && n.userId === userId);
  if (notif) {
    notif.read = true;
    writeData(data);
  }
}

/**
 * Marks all notifications for a given user as read.
 */
export async function markAllNotificationsAsRead(userId) {
  if (!userId) return;

  if (isSupabaseAvailable()) {
    try {
      await supabaseDb.markAllNotificationsRead(userId);
      return;
    } catch {
      // Fall through to fallback
    }
  }

  const data = readData();
  let updated = false;
  (data.notifications || []).forEach(n => {
    if (n.userId === userId && !n.read) {
      n.read = true;
      updated = true;
    }
  });

  if (updated) {
    writeData(data);
  }
}

/**
 * Retrieves join request status for a specific user and team.
 */
export async function getUserJoinRequestForTeam(teamId, userId) {
  if (!teamId || !userId) return null;

  if (isSupabaseAvailable()) {
    try {
      const res = await supabaseQuery(
        'SELECT * FROM "TeamJoinRequest" WHERE "teamId" = $1 AND "userId" = $2 LIMIT 1',
        [teamId, userId]
      );
      return res.rows[0] || null;
    } catch {
      // Fall through
    }
  }

  const data = readData();
  const req = (data.joinRequests || []).find(r => r.teamId === teamId && r.userId === userId);
  return req || null;
}

// ---------------- TEAM PROJECT INVITATIONS ----------------

/**
 * Creates and delivers a project invitation notification to a candidate student.
 * Enables project leaders to invite candidates discovered via Intelligent Match.
 */
export async function createTeamInvitation({ teamId, inviterId, inviteeId, role = 'Engineer' }) {
  if (!teamId || !inviterId || !inviteeId) {
    throw new Error('teamId, inviterId, and inviteeId are required');
  }

  if (isSupabaseAvailable()) {
    try {
      return await supabaseDb.createTeamInvitation({ teamId, inviterId, inviteeId, role });
    } catch (err) {
      if (isBusinessRuleError(err)) {
        throw err;
      }
      console.warn('Supabase createTeamInvitation failed, falling back to local store:', err.message);
    }
  }

  const data = readData();
  const team = data.teams.find(t => t.id === teamId);
  if (!team) throw new Error('Target team not found');
  const project = data.projects.find(p => p.id === team.projectId);
  const inviter = data.users.find(u => u.id === inviterId);
  const invitee = data.users.find(u => u.id === inviteeId);
  if (!invitee) throw new Error('Invited user not found');

  if ((team.memberships || []).some(m => m.userId === inviteeId)) {
    throw new Error(`${invitee.name} is already a member of this team`);
  }

  if (!data.notifications) data.notifications = [];
  const existingPending = data.notifications.find(n => {
    if (n.userId !== inviteeId || n.type !== 'PROJECT_INVITATION') return false;
    try {
      const p = JSON.parse(n.data || '{}');
      return p.teamId === teamId && p.status === 'PENDING';
    } catch {
      return false;
    }
  });
  if (existingPending) {
    throw new Error(`An active invitation has already been sent to ${invitee.name}`);
  }

  const invitationId = `inv-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const invitationData = {
    invitationId,
    teamId,
    teamName: team.name,
    projectId: project?.id,
    projectTitle: project?.title || 'Capstone Project',
    inviterId,
    inviterName: inviter?.name || 'Project Lead',
    inviterAvatar: inviter?.avatarUrl || null,
    role,
    status: 'PENDING',
  };
  const notificationTitle = `Team Invitation: ${project?.title || team.name}`;
  const notificationMessage = `${inviter?.name || 'Project Lead'} invited you to join ${team.name} as ${role}.`;

  const notifId = `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const newNotif = {
    id: notifId,
    userId: inviteeId,
    title: notificationTitle,
    message: notificationMessage,
    type: 'PROJECT_INVITATION',
    link: `/teams/${team.id}`,
    data: JSON.stringify(invitationData),
    read: false,
    createdAt: new Date().toISOString(),
  };

  data.notifications.unshift(newNotif);
  writeData(data);

  return {
    id: invitationId,
    notificationId: notifId,
    ...invitationData,
  };
}

/**
 * Handles accepting or declining a project team invitation by the invited candidate.
 * If accepted: adds student directly to the project team and alerts the inviter.
 * If declined: records rejection and alerts the inviter.
 */
export async function respondToTeamInvitation({ invitationId, userId, decision }) {
  if (!invitationId || !userId || !decision) {
    throw new Error('invitationId, userId, and decision are required');
  }

  const normalizedDecision = decision.toUpperCase();
  if (normalizedDecision !== 'ACCEPT' && normalizedDecision !== 'REJECT') {
    throw new Error('Decision must be either ACCEPT or REJECT');
  }

  if (isSupabaseAvailable()) {
    try {
      return await supabaseDb.respondToTeamInvitation({ invitationId, userId, decision: normalizedDecision });
    } catch (err) {
      if (isBusinessRuleError(err)) {
        throw err;
      }
      console.warn('Supabase respondToTeamInvitation failed, falling back to local store:', err.message);
    }
  }

  // 2. Fallback storage
  const data = readData();
  const notif = (data.notifications || []).find(n => {
    if (n.userId !== userId || n.type !== 'PROJECT_INVITATION') return false;
    try {
      const p = JSON.parse(n.data || '{}');
      return p.invitationId === invitationId;
    } catch {
      return false;
    }
  });

  if (!notif) {
    throw new Error('Invitation not found or not authorized for this user.');
  }

  const parsedData = JSON.parse(notif.data || '{}');
  if (parsedData.status !== 'PENDING') {
    throw new Error(`This invitation has already been ${parsedData.status.toLowerCase()}.`);
  }

  const newStatus = normalizedDecision === 'ACCEPT' ? 'ACCEPTED' : 'DECLINED';
  parsedData.status = newStatus;
  notif.data = JSON.stringify(parsedData);
  notif.read = true;

  const invitee = (data.users || []).find(u => u.id === userId) || { name: 'Student' };

  if (normalizedDecision === 'ACCEPT') {
    await addTeamMember(parsedData.teamId, userId, parsedData.role || 'MEMBER');

    data.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: parsedData.inviterId,
      title: 'Invitation Accepted! 🎉',
      message: `${invitee.name} accepted your invitation to join ${parsedData.projectTitle} as ${parsedData.role || 'Member'}!`,
      type: 'INVITATION_ACCEPTED',
      link: `/teams/${parsedData.teamId}`,
      data: JSON.stringify({
        teamId: parsedData.teamId,
        projectId: parsedData.projectId,
        joinedUserId: userId,
        joinedUserName: invitee.name,
      }),
      read: false,
      createdAt: new Date().toISOString(),
    });
  } else {
    data.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: parsedData.inviterId,
      title: 'Invitation Declined',
      message: `${invitee.name} declined the invitation to join ${parsedData.projectTitle}.`,
      type: 'INVITATION_REJECTED',
      link: `/projects/${parsedData.projectId || ''}`,
      data: JSON.stringify({
        teamId: parsedData.teamId,
        projectId: parsedData.projectId,
        declinedUserId: userId,
        declinedUserName: invitee.name,
      }),
      read: false,
      createdAt: new Date().toISOString(),
    });
  }

  writeData(data);
  return {
    success: true,
    status: newStatus,
    teamId: parsedData.teamId,
  };
}

export async function getAdminProjectsHistory() {
  if (isSupabaseAvailable()) {
    try {
      const overview = await supabaseDb.getAdminProjectsHistory();
      if (overview && overview.projects && overview.projects.length > 0) {
        return overview;
      }
    } catch (dbErr) {
      console.warn('Supabase getAdminProjectsHistory failed, falling back to local store:', dbErr.message);
    }
  }

  const data = readData();
  const usersMap = new Map(data.users.map(u => [u.id, u]));
  const memberships = data.teams.flatMap(t =>
    (t.memberships || []).map(m => ({
      teamId: t.id,
      userId: m.userId,
      role: m.role,
      joinedAt: m.joinedAt,
    }))
  );

  return buildProjectHistoryOverview({
    projects: data.projects || [],
    teams: data.teams || [],
    memberships,
    tasks: data.tasks || [],
    contributions: data.contributions || [],
    usersMap,
  });
}


import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findUserByEmail,
  findUserById,
  createUser,
  updateUserProfile,
  getAllProjects,
  getProjectById,
  createProject,
  getTeamById,
  addTeamMember,
  createTeamInvitation,
  respondToTeamInvitation,
  createJoinRequest,
  respondToJoinRequest,
  createTask,
  updateTaskStatus,
  submitDeliverable,
  reviewDeliverable,
  submitPeerFeedback,
  createDispute,
  resolveDispute,
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getAllSkills,
} from '../src/services/store.js';

test('Integration Suite: Supabase & Store Core Operations', async (t) => {
  await t.test('getAllSkills returns seeded competencies', async () => {
    const skills = await getAllSkills();
    assert.ok(Array.isArray(skills), 'Skills must be an array');
    assert.ok(skills.length >= 10, 'Must have at least 10 skills');
    assert.ok(skills.some(s => s.name === 'React' || s.name === 'Next.js'));
  });

  await t.test('getAllProjects returns active capstones', async () => {
    const projects = await getAllProjects();
    assert.ok(Array.isArray(projects), 'Projects must be an array');
    assert.ok(projects.length >= 2, 'Must have active projects');
    const teamsync = projects.find(p => p.id === 'proj-teamsync');
    assert.ok(teamsync, 'TeamSync AI project must exist');
    assert.equal(teamsync.category, 'Web Development');
  });

  await t.test('getTeamById returns team with members and tasks', async () => {
    const team = await getTeamById('team-alpha');
    assert.ok(team, 'Team Alpha must exist');
    assert.equal(team.name, 'Alpha Core Innovators');
    assert.ok(Array.isArray(team.members), 'Team must have members array');
    assert.ok(team.members.length >= 1, 'Team must have members');
  });

  await t.test('Notification workflow for team invitations', async () => {
    // Check notifications for Alex Chen
    const notifs = await getUserNotifications('usr-student-1');
    assert.ok(notifs, 'Must return notifications response');
    assert.ok(Array.isArray(notifs.notifications), 'Notifications must be an array');

    // Mark all as read
    await markAllNotificationsAsRead('usr-student-1');
    const updated = await getUserNotifications('usr-student-1');
    assert.equal(updated.unreadCount, 0, 'Unread count must be 0 after markAll');
  });

  await t.test('Task creation and status progression', async () => {
    const task = await createTask({
      teamId: 'team-alpha',
      title: 'End-to-End Audit Verification Task',
      description: 'Audit test task for status progression',
      priority: 'HIGH',
      assignedToId: 'usr-student-1',
      createdById: 'usr-student-1',
      dueDate: new Date(Date.now() + 86400000 * 3).toISOString(),
      estimatedHours: 4,
      acceptanceCriteria: 'Automated test passes cleanly',
    });

    assert.ok(task.id, 'Task must have an ID');
    assert.equal(task.title, 'End-to-End Audit Verification Task');
    assert.equal(task.status, 'TODO');

    // Transition to IN_PROGRESS
    const inProgress = await updateTaskStatus(task.id, 'IN_PROGRESS', 'usr-student-1');
    assert.equal(inProgress.status, 'IN_PROGRESS');

    // Transition to COMPLETED
    const completed = await updateTaskStatus(task.id, 'COMPLETED', 'usr-student-1');
    assert.equal(completed.status, 'COMPLETED');
  });
});

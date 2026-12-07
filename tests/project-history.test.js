import test from 'node:test';
import assert from 'node:assert/strict';
import { buildProjectHistoryOverview, isProjectOngoing } from '../src/lib/project-history.js';

test('isProjectOngoing identifies active/recruiting vs completed/archived projects', () => {
  assert.equal(isProjectOngoing('IN_PROGRESS'), true);
  assert.equal(isProjectOngoing('RECRUITING'), true);
  assert.equal(isProjectOngoing('COMPLETED'), false);
  assert.equal(isProjectOngoing('ARCHIVED'), false);
});

test('buildProjectHistoryOverview aggregates ongoing count, members, deadlines, and contributions', () => {
  const usersMap = new Map([
    ['u1', { id: 'u1', name: 'Alex Chen', email: 'alex@uni.edu', role: 'STUDENT', avatarUrl: null }],
    ['u2', { id: 'u2', name: 'Hannah Abbott', email: 'hannah@uni.edu', role: 'STUDENT', avatarUrl: null }],
  ]);

  const result = buildProjectHistoryOverview({
    projects: [
      {
        id: 'p1',
        title: 'AI Capstone',
        description: 'Smart team matcher',
        category: 'AI/ML',
        status: 'IN_PROGRESS',
        deadline: '2026-12-20T00:00:00.000Z',
        expectedTeamSize: 4,
        ownerId: 'u1',
      },
      {
        id: 'p2',
        title: 'Legacy Archive',
        description: 'Old project',
        category: 'IoT',
        status: 'COMPLETED',
        deadline: '2026-05-01T00:00:00.000Z',
        expectedTeamSize: 3,
        ownerId: 'u2',
      },
    ],
    teams: [
      { id: 't1', name: 'Alpha', projectId: 'p1', status: 'ACTIVE' },
      { id: 't2', name: 'Beta', projectId: 'p2', status: 'SUBMITTED' },
    ],
    memberships: [
      { teamId: 't1', userId: 'u1', role: 'PROJECT_LEAD', joinedAt: '2026-09-01' },
      { teamId: 't1', userId: 'u2', role: 'MEMBER', joinedAt: '2026-09-02' },
    ],
    tasks: [
      { id: 'tk1', teamId: 't1', title: 'Setup API', status: 'COMPLETED', assignedToId: 'u1' },
      { id: 'tk2', teamId: 't1', title: 'Build UI', status: 'IN_PROGRESS', assignedToId: 'u2' },
    ],
    contributions: [
      {
        id: 'c1',
        teamId: 't1',
        userId: 'u1',
        eventType: 'TASK_COMPLETED',
        title: 'Completed: "Setup API"',
        details: 'Built endpoints',
        weight: 1.5,
        timestamp: '2026-11-29T10:00:00.000Z',
      },
      {
        id: 'c2',
        teamId: 't1',
        userId: 'u2',
        eventType: 'TASK_PROGRESS',
        title: 'Updated: "Build UI"',
        details: 'Created layout',
        weight: 0.5,
        timestamp: '2026-11-30T10:00:00.000Z',
      },
    ],
    usersMap,
  });

  assert.equal(result.summary.totalProjects, 2);
  assert.equal(result.summary.ongoingCount, 1);
  assert.equal(result.summary.completedCount, 1);
  assert.equal(result.summary.totalActiveMembers, 2);
  assert.equal(result.summary.totalContributions, 2);

  const p1 = result.projects.find(p => p.id === 'p1');
  assert.equal(p1.title, 'AI Capstone');
  assert.equal(p1.memberCount, 2);
  assert.equal(p1.deadline, '2026-12-20T00:00:00.000Z');
  assert.equal(p1.contributionStats.totalPoints, 2.0);
  assert.equal(p1.contributionStats.totalEvents, 2);
  assert.equal(p1.contributionStats.latestContribution.id, 'c2');
  assert.equal(p1.taskStats.completed, 1);
  assert.equal(p1.taskStats.total, 2);
});

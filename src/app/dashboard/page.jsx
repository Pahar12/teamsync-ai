'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Users,
  FolderKanban,
  CheckSquare,
  TrendingUp,
  Clock,
  SlidersHorizontal,
  Award,
  Camera,
  CheckCircle2,
  Send,
  X,
  History,
  Loader2,
  ClipboardList,
  ArrowRight,
} from 'lucide-react';
import AvatarUploader from '@/components/common/AvatarUploader';
import UserAvatar from '@/components/common/UserAvatar';

function formatRelativeTime(ts) {
  if (!ts) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(ts).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(ts).toLocaleDateString();
}

export default function DashboardPage() {
  const [user, setUser] = useState(null);
  const [projects, setProjects] = useState([]);
  const [dashboard, setDashboard] = useState({
    teams: [],
    assignedTasks: [],
    latestContribution: null,
    contributionHistory: [],
    myContributionPoints: 0,
  });
  const [loading, setLoading] = useState(true);

  // Task Status & "What I did" Update Modal state
  const [selectedTask, setSelectedTask] = useState(null);
  const [nextStatus, setNextStatus] = useState('IN_PROGRESS');
  const [statusNote, setStatusNote] = useState('');
  const [submittingStatus, setSubmittingStatus] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusError, setStatusError] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      const [meResult, projResult, dashResult] = await Promise.allSettled([
        fetch('/api/auth/me', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)),
        fetch('/api/projects', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)),
        fetch('/api/dashboard', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)),
      ]);

      if (meResult.status === 'fulfilled' && meResult.value?.authenticated) {
        setUser(meResult.value.user);
      }

      if (projResult.status === 'fulfilled' && projResult.value?.projects) {
        setProjects(projResult.value.projects);
      }

      if (dashResult.status === 'fulfilled' && dashResult.value && !dashResult.value.error) {
        setDashboard(dashResult.value);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();

    const handleUserUpdated = (e) => {
      if (e.detail) setUser(e.detail);
    };
    window.addEventListener('teamsync-user-updated', handleUserUpdated);
    return () => window.removeEventListener('teamsync-user-updated', handleUserUpdated);
  }, [loadDashboard]);

  const openStatusModal = (task) => {
    setSelectedTask(task);
    setNextStatus(task.status === 'TODO' ? 'IN_PROGRESS' : task.status === 'IN_PROGRESS' ? 'COMPLETED' : task.status);
    setStatusNote('');
    setStatusError('');
  };

  const handleSubmitStatusUpdate = async (e) => {
    e.preventDefault();
    if (!selectedTask) return;
    if (!statusNote.trim()) {
      setStatusError('Please describe what you worked on or completed.');
      return;
    }

    setSubmittingStatus(true);
    setStatusError('');
    try {
      const res = await fetch(`/api/teams/${selectedTask.teamId}/tasks`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId: selectedTask.id,
          status: nextStatus,
          statusNote: statusNote.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setStatusError(data.error || 'Failed to update task status');
        return;
      }

      setSelectedTask(null);
      setStatusNote('');
      setStatusMessage('Status updated and recorded in Contribution History.');
      setTimeout(() => setStatusMessage(''), 4500);
      await loadDashboard();
    } catch (err) {
      setStatusError(err.message || 'Network error while updating status');
    } finally {
      setSubmittingStatus(false);
    }
  };

  const assignedTasks = dashboard.assignedTasks || [];
  const openAssignedCount = assignedTasks.filter(t => t.status !== 'COMPLETED').length;
  const activeTeam = dashboard.teams?.[0] || null;
  const latestContribution = dashboard.latestContribution;
  const contributionHistory = dashboard.contributionHistory || [];

  return (
    <div style={{ padding: '28px 0 64px 0' }}>
      <div className="container">
        {/* Page Header */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          paddingBottom: '20px',
          borderBottom: '1px solid var(--border-light)',
          marginBottom: '20px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {user && (
              <AvatarUploader
                user={user}
                compact
                onSaved={(updatedUser) => setUser(updatedUser)}
              />
            )}
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: '700', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
                {user ? `Welcome back, ${user.name.split(' ')[0]}` : 'Workspace Dashboard'}
              </h1>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Assigned tasks, status updates, and team contribution history.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Link href="/admin" className="btn btn-secondary">
              <History size={14} />
              <span>Project History</span>
            </Link>
            <Link href="/projects/new" className="btn btn-secondary">
              <FolderKanban size={14} />
              <span>New Project</span>
            </Link>
            <Link href="/projects/proj-teamsync/matches" className="btn btn-primary">
              <SlidersHorizontal size={14} />
              <span>Team Matcher</span>
            </Link>
          </div>
        </div>

        {/* Status Confirmation Banner */}
        {statusMessage && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 14px',
            backgroundColor: 'var(--success-bg)',
            color: 'var(--success)',
            border: '1px solid var(--success-border)',
            borderRadius: '6px',
            marginBottom: '16px',
            fontSize: '0.85rem',
            fontWeight: '500',
          }}>
            <CheckCircle2 size={15} />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Profile Photo Card / Sign-in Prompt */}
        {!loading && user ? (
          <AvatarUploader
            user={user}
            onSaved={(updatedUser) => setUser(updatedUser)}
          />
        ) : !loading && !user ? (
          <div
            className="card"
            style={{
              padding: '16px 20px',
              marginBottom: '20px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '6px',
                backgroundColor: 'var(--primary-light)',
                color: 'var(--primary)',
                border: '1px solid var(--primary-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Camera size={16} />
              </div>
              <div>
                <div style={{ fontWeight: '600', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                  Sign in to view your assigned tasks and profile settings
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Track tasks assigned to you, submit work updates, and sync your profile photo.
                </div>
              </div>
            </div>
            <Link href="/login?redirect=/dashboard" className="btn btn-primary">
              Sign in
            </Link>
          </div>
        ) : null}

        {/* Unified 4-Column Metric Strip */}
        <div
          className="card"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            marginBottom: '24px',
            overflow: 'hidden',
          }}
        >
          {[
            {
              label: 'Active Teams',
              value: user ? `${dashboard.teams.length}` : '—',
              sub: activeTeam ? activeTeam.name : 'No active team yet',
              icon: Users,
            },
            {
              label: 'Assigned Work',
              value: user ? `${openAssignedCount} open` : '—',
              sub: user ? `${assignedTasks.length} total tasks` : 'Sign in to view',
              icon: CheckSquare,
              accent: true,
            },
            {
              label: 'Availability',
              value: user ? `${user.studentProfile?.weeklyAvailabilityHours || 15} hrs/wk` : '—',
              sub: 'Weekly commitment',
              icon: Clock,
            },
            {
              label: 'Contributions',
              value: user ? `${dashboard.myContributionPoints} pts` : '—',
              sub: user ? `${contributionHistory.length} team events` : 'Verified updates',
              icon: Award,
            },
          ].map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                style={{
                  padding: '16px 20px',
                  borderRight: idx < 3 ? '1px solid var(--border-light)' : 'none',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {stat.label}
                  </span>
                  <Icon size={14} style={{ color: stat.accent ? 'var(--primary)' : 'var(--text-light)' }} />
                </div>
                <div
                  className="tabular-nums"
                  style={{ fontSize: '1.45rem', fontWeight: '700', color: stat.accent ? 'var(--primary)' : 'var(--text-primary)' }}
                >
                  {stat.value}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {stat.sub}
                </div>
              </div>
            );
          })}
        </div>

        {/* Main 2-Column Workspace: Work Assigned For You | Latest Contribution & History */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '20px',
          marginBottom: '24px',
        }}>
          {/* LEFT: WORK ASSIGNED FOR YOU */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '16px 20px',
              borderBottom: '1px solid var(--border-light)',
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <ClipboardList size={16} color="var(--primary)" />
                  <h2 style={{ fontSize: '1rem', fontWeight: '600' }}>Work Assigned For You</h2>
                </div>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Update status and log what you completed
                </p>
              </div>
              {activeTeam && (
                <Link href={`/teams/${activeTeam.id}/tasks`} className="btn btn-secondary" style={{ padding: '5px 10px', fontSize: '0.78rem' }}>
                  Task Board
                </Link>
              )}
            </div>

            <div style={{ padding: '16px 20px', flex: 1 }}>
              {loading ? (
                <div style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Loading your assigned tasks...
                </div>
              ) : !user ? (
                <div style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Sign in to view project tasks assigned to you.
                </div>
              ) : assignedTasks.length === 0 ? (
                <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', backgroundColor: 'var(--bg-page)', borderRadius: '6px', border: '1px dashed var(--border-medium)' }}>
                  No tasks assigned to you yet. Open your{' '}
                  <Link href={activeTeam ? `/teams/${activeTeam.id}/tasks` : '/projects'} style={{ color: 'var(--primary)', fontWeight: '600' }}>
                    team task board
                  </Link>{' '}
                  to pick up a task.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '420px', overflowY: 'auto' }}>
                  {assignedTasks.map(task => {
                    const isDone = task.status === 'COMPLETED';
                    const statusBadgeClass =
                      task.status === 'COMPLETED'
                        ? 'badge-success'
                        : task.status === 'IN_REVIEW'
                          ? 'badge-warning'
                          : task.status === 'IN_PROGRESS'
                            ? 'badge-primary'
                            : 'badge-gray';

                    return (
                      <div
                        key={task.id}
                        style={{
                          padding: '12px 14px',
                          border: '1px solid var(--border-light)',
                          backgroundColor: task.status === 'TODO' ? '#fdfaf8' : '#ffffff',
                          borderRadius: '6px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                        }}
                      >
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
                          <span className={`badge ${task.priority === 'URGENT' || task.priority === 'HIGH' ? 'badge-danger' : 'badge-gray'}`}>
                            {task.priority}
                          </span>
                          <span className={`badge ${statusBadgeClass}`}>
                            {task.status.replace('_', ' ')}
                          </span>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }} className="tabular-nums">
                            {task.estimatedHours || 4}h est.
                          </span>
                        </div>

                        <div style={{ fontWeight: '600', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                          {task.title}
                        </div>

                        {task.description && (
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                            {task.description}
                          </div>
                        )}

                        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', paddingTop: '8px', borderTop: '1px solid var(--border-light)' }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Assigned by <strong style={{ color: 'var(--text-secondary)' }}>{task.createdByName || 'Teammate'}</strong>
                            {task.projectTitle ? ` · ${task.projectTitle}` : ''}
                          </div>

                          <button
                            type="button"
                            onClick={() => openStatusModal(task)}
                            className={isDone ? 'btn btn-secondary' : 'btn btn-primary'}
                            style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                          >
                            <Send size={12} />
                            <span>{isDone ? 'Add Update' : 'Update Status'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: LATEST CONTRIBUTION & HISTORY */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '16px 20px',
              borderBottom: '1px solid var(--border-light)',
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <History size={16} color="var(--primary)" />
                  <h2 style={{ fontSize: '1rem', fontWeight: '600' }}>Latest Contribution &amp; History</h2>
                </div>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Timestamped work updates across your teams
                </p>
              </div>
              {activeTeam && (
                <Link href={`/teams/${activeTeam.id}/analytics`} className="btn btn-secondary" style={{ padding: '5px 10px', fontSize: '0.78rem' }}>
                  <TrendingUp size={13} />
                  <span>Analytics</span>
                </Link>
              )}
            </div>

            <div style={{ padding: '16px 20px', flex: 1 }}>
              {loading ? (
                <div style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Loading your assigned tasks...
                </div>
              ) : !user ? (
                <div style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Sign in to view your latest contributions and activity history.
                </div>
              ) : !latestContribution ? (
                <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', backgroundColor: 'var(--bg-page)', borderRadius: '6px', border: '1px dashed var(--border-medium)' }}>
                  No contributions recorded yet. Update a task status to log your first work update.
                </div>
              ) : (
                <>
                  {/* Latest Contribution Highlight */}
                  <div style={{
                    padding: '14px',
                    borderRadius: '6px',
                    backgroundColor: 'var(--primary-light)',
                    border: '1px solid var(--primary-border)',
                    marginBottom: '14px',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <span style={{ fontSize: '0.7rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--primary)' }}>
                        Latest Contribution
                      </span>
                      <span className="badge badge-primary tabular-nums">
                        +{latestContribution.weight} pts · {formatRelativeTime(latestContribution.timestamp)}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                      <UserAvatar
                        user={latestContribution.user}
                        name={latestContribution.userName || latestContribution.user?.name || 'Teammate'}
                        size={30}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: '600', fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                          {latestContribution.title}
                        </div>
                        <div style={{ fontSize: '0.81rem', color: 'var(--text-secondary)', marginTop: '3px', lineHeight: 1.45 }}>
                          {latestContribution.details}
                        </div>
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '5px' }}>
                          {latestContribution.user?.name || latestContribution.userName || 'Teammate'}
                          {latestContribution.projectTitle ? ` · ${latestContribution.projectTitle}` : ''}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.72rem', fontWeight: '600', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.04em', marginBottom: '8px' }}>
                    History ({contributionHistory.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '260px', overflowY: 'auto' }}>
                    {contributionHistory.map((evt, idx) => (
                      <div
                        key={`${evt.id}-${idx}`}
                        style={{
                          padding: '10px 12px',
                          border: '1px solid var(--border-light)',
                          borderRadius: '6px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: '10px',
                          backgroundColor: '#ffffff',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '9px', flex: 1 }}>
                          <UserAvatar
                            user={evt.user}
                            name={evt.userName || evt.user?.name || 'Teammate'}
                            size={26}
                          />
                          <div>
                            <div style={{ fontWeight: '600', fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                              {evt.title}
                            </div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                              {evt.details}
                            </div>
                            <div style={{ fontSize: '0.71rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                              {evt.user?.name || evt.userName || 'Teammate'} · {formatRelativeTime(evt.timestamp)}
                            </div>
                          </div>
                        </div>
                        <span className="badge badge-gray tabular-nums" style={{ whiteSpace: 'nowrap' }}>
                          +{evt.weight} pts
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Active Projects Table */}
        <div className="card">
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-light)',
          }}>
            <div>
              <h2 style={{ fontSize: '1rem', fontWeight: '600' }}>Open Capstone Projects</h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Explore active projects and check candidate match scores
              </p>
            </div>
            <Link href="/projects" className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
              <span>View all ({projects.length})</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-light)', textAlign: 'left', color: 'var(--text-muted)', backgroundColor: '#fafaf9' }}>
                  <th style={{ padding: '10px 20px', fontWeight: '500' }}>Project</th>
                  <th style={{ padding: '10px 14px', fontWeight: '500' }}>Category</th>
                  <th style={{ padding: '10px 14px', fontWeight: '500' }}>Team Size</th>
                  <th style={{ padding: '10px 14px', fontWeight: '500' }}>Status</th>
                  <th style={{ padding: '10px 20px', fontWeight: '500', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {projects.slice(0, 4).map(p => (
                  <tr key={p.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '12px 20px' }}>
                      <Link href={`/projects/${p.id}`} style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                        {p.title}
                      </Link>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {p.description?.slice(0, 80)}...
                      </div>
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span className="badge badge-gray">{p.category}</span>
                    </td>
                    <td style={{ padding: '12px 14px', color: 'var(--text-secondary)' }} className="tabular-nums">
                      {p.expectedTeamSize} members
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span className={`badge ${p.status === 'IN_PROGRESS' ? 'badge-success' : 'badge-primary'}`}>
                        {p.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px 20px', textAlign: 'right' }}>
                      <Link href={`/projects/${p.id}/matches`} className="btn btn-secondary" style={{ padding: '5px 10px', fontSize: '0.76rem' }}>
                        View Matches
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal: Give Status & Log What You Did */}
      {selectedTask && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            backgroundColor: 'rgba(24, 24, 27, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => !submittingStatus && setSelectedTask(null)}
        >
          <div
            className="card"
            style={{ width: '100%', maxWidth: '460px', padding: '24px', backgroundColor: '#ffffff', boxShadow: 'var(--shadow-lg)' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: '600', color: 'var(--primary)', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Task Status &amp; Work Log
                </div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                  {selectedTask.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => !submittingStatus && setSelectedTask(null)}
                style={{ padding: '4px', color: 'var(--text-muted)' }}
              >
                <X size={17} />
              </button>
            </div>

            {statusError && (
              <div style={{
                padding: '9px 12px',
                backgroundColor: 'var(--danger-bg)',
                color: 'var(--danger)',
                border: '1px solid var(--danger-border)',
                borderRadius: '6px',
                fontSize: '0.8rem',
                marginBottom: '12px',
              }}>
                {statusError}
              </div>
            )}

            <form onSubmit={handleSubmitStatusUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>
                  Updated status
                </label>
                <select value={nextStatus} onChange={e => setNextStatus(e.target.value)}>
                  <option value="IN_PROGRESS">In Progress (+0.5 pts)</option>
                  <option value="IN_REVIEW">In Review / Ready for Peer Check (+1.0 pts)</option>
                  <option value="COMPLETED">Completed (+1.5 pts)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>
                  What did you complete? *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe the changes, PR, or deliverable completed..."
                  value={statusNote}
                  onChange={e => setStatusNote(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
                <button
                  type="button"
                  disabled={submittingStatus}
                  onClick={() => setSelectedTask(null)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingStatus}
                  className="btn btn-primary"
                >
                  {submittingStatus ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={14} />
                      <span>Save Update</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

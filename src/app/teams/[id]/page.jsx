'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import {
  Users,
  CheckSquare,
  BarChart3,
  Scale,
  Award,
  Clock,
  UserPlus,
  CheckCircle2,
  X,
  Send,
} from 'lucide-react';
import UserAvatar from '@/components/common/UserAvatar';

export default function TeamOverviewPage({ params }) {
  const unwrappedParams = use(params);
  const teamId = unwrappedParams.id;

  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [joinStatus, setJoinStatus] = useState(null);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinMessage, setJoinMessage] = useState('');
  const [submittingJoin, setSubmittingJoin] = useState(false);
  const [joinSuccessNotice, setJoinSuccessNotice] = useState('');
  const [joinError, setJoinError] = useState('');

  const loadTeamData = async () => {
    try {
      const [teamRes, meRes, joinRes] = await Promise.all([
        fetch(`/api/teams/${teamId}`, { cache: 'no-store' }).then(r => r.json()),
        fetch('/api/auth/me', { cache: 'no-store' }).then(r => r.json()).catch(() => ({})),
        fetch(`/api/teams/${teamId}/join-requests`, { cache: 'no-store' }).then(r => r.json()).catch(() => ({})),
      ]);

      if (teamRes.team) setTeam(teamRes.team);
      if (meRes.authenticated) setCurrentUser(meRes.user);
      if (joinRes && !joinRes.error) setJoinStatus(joinRes);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeamData();
  }, [teamId]);

  const handleSendJoinRequest = async (e) => {
    e.preventDefault();
    setSubmittingJoin(true);
    setJoinError('');
    setJoinSuccessNotice('');

    try {
      const res = await fetch(`/api/teams/${teamId}/join-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: joinMessage }),
      });

      const data = await res.json();
      if (!res.ok) {
        setJoinError(data.error || 'Failed to send join request');
        return;
      }

      setJoinSuccessNotice('Join request sent to team leadership.');
      setShowJoinModal(false);
      setJoinMessage('');
      await loadTeamData();
    } catch (err) {
      setJoinError(err.message || 'Error submitting join request');
    } finally {
      setSubmittingJoin(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '56px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        Loading team workspace...
      </div>
    );
  }

  if (!team) {
    return (
      <div className="container" style={{ padding: '56px 0', textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: '600' }}>Team not found</h2>
        <Link href="/projects" className="btn btn-primary" style={{ marginTop: '14px' }}>Browse Projects</Link>
      </div>
    );
  }

  const tasks = team.tasks || [];
  const completedTasks = tasks.filter(t => t.status === 'COMPLETED').length;
  const inReviewTasks = tasks.filter(t => t.status === 'IN_REVIEW').length;
  const members = team.members || [];
  const disputes = team.disputes || [];
  const openDisputes = disputes.filter(d => d.status === 'OPEN' || d.status === 'UNDER_REVIEW').length;

  const isUserMember = currentUser && members.some(m => m.userId === currentUser.id);
  const hasPendingRequest = joinStatus?.existingRequest?.status === 'PENDING';
  const hasRejectedRequest = joinStatus?.existingRequest?.status === 'REJECTED';
  const isTeamFull = members.length >= (team.project?.expectedTeamSize || 5);

  return (
    <div style={{ padding: '28px 0 64px 0' }}>
      <div className="container">
        {joinSuccessNotice && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 14px',
            backgroundColor: 'var(--success-bg)',
            border: '1px solid var(--success-border)',
            borderRadius: '6px',
            color: 'var(--success)',
            marginBottom: '16px',
            fontSize: '0.85rem',
            fontWeight: '500',
          }}>
            <CheckCircle2 size={15} />
            <span>{joinSuccessNotice}</span>
          </div>
        )}

        {/* Header & Workspace Subnav */}
        <div style={{ marginBottom: '20px', paddingBottom: '18px', borderBottom: '1px solid var(--border-light)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
            <Link href="/projects">Projects</Link>
            <span>/</span>
            <Link href={`/projects/${team.projectId}`}>{team.project?.title || 'Project'}</Link>
            <span>/</span>
            <span style={{ color: 'var(--text-primary)', fontWeight: '500' }}>Team Workspace</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '14px' }}>
            <div>
              <h1 style={{ fontSize: '1.55rem', fontWeight: '700', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
                {team.name}
              </h1>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '3px' }}>
                Project: {team.project?.title}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              {!isUserMember && (
                <div>
                  {hasPendingRequest ? (
                    <span className="badge badge-primary" style={{ padding: '7px 11px' }}>
                      <Clock size={13} />
                      <span>Join Request Pending</span>
                    </span>
                  ) : isTeamFull ? (
                    <span className="badge badge-gray" style={{ padding: '7px 11px' }}>
                      Team Full ({members.length}/{team.project?.expectedTeamSize || 5})
                    </span>
                  ) : (
                    <button onClick={() => setShowJoinModal(true)} className="btn btn-primary">
                      <UserPlus size={14} />
                      <span>{hasRejectedRequest ? 'Re-request to Join' : 'Request to Join'}</span>
                    </button>
                  )}
                </div>
              )}

              <Link href={`/teams/${team.id}/tasks`} className="btn btn-secondary">
                <CheckSquare size={14} />
                <span>Tasks ({tasks.length})</span>
              </Link>
              <Link href={`/teams/${team.id}/analytics`} className="btn btn-secondary">
                <BarChart3 size={14} />
                <span>Analytics</span>
              </Link>
              <Link href={`/teams/${team.id}/feedback`} className="btn btn-secondary">
                <Scale size={14} />
                <span>Reviews {openDisputes > 0 && `(${openDisputes})`}</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Unified 4-Column Summary Strip */}
        <div
          className="card"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            marginBottom: '22px',
            overflow: 'hidden',
          }}
        >
          {[
            { label: 'Active Members', value: `${members.length} / ${team.project?.expectedTeamSize || 4}`, sub: 'Enrolled teammates', accent: true },
            { label: 'Task Completion', value: `${tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0}%`, sub: `${completedTasks} of ${tasks.length} tasks done` },
            { label: 'In Review', value: `${inReviewTasks}`, sub: 'Awaiting peer sign-off' },
            { label: 'Open Disputes', value: `${openDisputes}`, sub: 'Mediation records' },
          ].map((stat, idx) => (
            <div key={stat.label} style={{ padding: '16px 20px', borderRight: idx < 3 ? '1px solid var(--border-light)' : 'none' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {stat.label}
              </div>
              <div className="tabular-nums" style={{ fontSize: '1.45rem', fontWeight: '700', color: stat.accent ? 'var(--primary)' : 'var(--text-primary)', marginTop: '4px' }}>
                {stat.value}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{stat.sub}</div>
            </div>
          ))}
        </div>

        {/* 2-Column: Team Roster & Contribution Stream */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: '20px' }}>
          {/* Team Roster */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid var(--border-light)' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: '600' }}>Team Members</h2>
              <span className="badge badge-gray">{members.length} enrolled</span>
            </div>

            <div style={{ padding: '14px 20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {members.map(m => (
                <div
                  key={m.userId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    backgroundColor: 'var(--bg-page)',
                    border: '1px solid var(--border-light)',
                    borderRadius: '6px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <UserAvatar user={m.user} size={34} />
                    <div>
                      <div style={{ fontWeight: '600', fontSize: '0.88rem' }}>{m.user?.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {m.user?.studentProfile?.department || 'Student'} · {m.user?.studentProfile?.weeklyAvailabilityHours || 15}h/wk
                      </div>
                    </div>
                  </div>
                  <span className="badge badge-primary">{m.role}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Contribution Stream */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid var(--border-light)' }}>
              <div>
                <h2 style={{ fontSize: '1rem', fontWeight: '600' }}>Latest Contribution &amp; History</h2>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Verified work updates and completed tasks
                </p>
              </div>
              <Award size={16} color="var(--primary)" />
            </div>

            <div style={{ padding: '14px 20px' }}>
              {(!team.contributions || team.contributions.length === 0) ? (
                <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem', backgroundColor: 'var(--bg-page)', borderRadius: '6px', border: '1px dashed var(--border-medium)' }}>
                  No contributions recorded yet. Update a task status to log team progress.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(() => {
                    const latest = team.latestContribution || team.contributions[0];
                    return (
                      <div style={{
                        padding: '12px 14px',
                        borderRadius: '6px',
                        backgroundColor: 'var(--primary-light)',
                        border: '1px solid var(--primary-border)',
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <span style={{ fontSize: '0.7rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--primary)' }}>
                            Latest Contribution
                          </span>
                          <span className="badge badge-primary tabular-nums">
                            +{latest.weight} pts · {latest.timestamp ? new Date(latest.timestamp).toLocaleDateString() : 'Recent'}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '9px' }}>
                          <UserAvatar user={latest.user} name={latest.user?.name || 'Teammate'} size={30} />
                          <div>
                            <div style={{ fontWeight: '600', fontSize: '0.86rem' }}>{latest.title}</div>
                            <div style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{latest.details}</div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                              By {latest.user?.name || 'Teammate'}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  <div style={{ fontSize: '0.72rem', fontWeight: '600', textTransform: 'uppercase', color: 'var(--text-muted)', marginTop: '4px' }}>
                    History ({team.contributions.length})
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '280px', overflowY: 'auto' }}>
                    {team.contributions.map((evt, idx) => (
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
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '9px', flex: 1 }}>
                          <UserAvatar user={evt.user} name={evt.user?.name || 'Teammate'} size={26} />
                          <div>
                            <div style={{ fontWeight: '600', fontSize: '0.82rem' }}>{evt.title}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{evt.details}</div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                              {evt.user?.name || 'Teammate'} · {evt.timestamp ? new Date(evt.timestamp).toLocaleString() : ''}
                            </div>
                          </div>
                        </div>
                        <span className="badge badge-gray tabular-nums">+{evt.weight} pts</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Join Request Modal */}
        {showJoinModal && (
          <div style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(24, 24, 27, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}>
            <div className="card" style={{ padding: '24px', maxWidth: '460px', width: '100%', boxShadow: 'var(--shadow-lg)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '700' }}>Request to Join Team</h3>
                <button onClick={() => setShowJoinModal(false)} style={{ color: 'var(--text-muted)' }}>
                  <X size={18} />
                </button>
              </div>

              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '16px' }}>
                Send a request to join <strong>{team.name}</strong> for <em>{team.project?.title}</em>.
              </p>

              {joinError && (
                <div style={{
                  padding: '9px 12px',
                  backgroundColor: 'var(--danger-bg)',
                  color: 'var(--danger)',
                  border: '1px solid var(--danger-border)',
                  borderRadius: '6px',
                  fontSize: '0.8rem',
                  marginBottom: '12px',
                }}>
                  {joinError}
                </div>
              )}

              <form onSubmit={handleSendJoinRequest}>
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>
                    Note to Team Lead (optional)
                  </label>
                  <textarea
                    rows={3}
                    value={joinMessage}
                    onChange={(e) => setJoinMessage(e.target.value)}
                    placeholder="Mention your relevant skills and weekly availability..."
                  />
                </div>

                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setShowJoinModal(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={submittingJoin} className="btn btn-primary">
                    <Send size={14} />
                    <span>{submittingJoin ? 'Sending...' : 'Submit Request'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

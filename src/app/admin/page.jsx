'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Users,
  FolderKanban,
  Award,
  Search,
  Calendar,
  History,
  ChevronRight,
  Plus,
  X,
  ArrowUpRight,
  CheckSquare,
} from 'lucide-react';
import UserAvatar from '@/components/common/UserAvatar';

function formatRelativeTime(ts) {
  if (!ts) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(ts).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(ts).toLocaleDateString();
}

function getDeadlineMeta(deadline) {
  if (!deadline) return { label: 'No deadline set', sub: '', urgent: false };
  const dateObj = new Date(deadline);
  const formatted = dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const diffDays = Math.ceil((dateObj.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { label: formatted, sub: `${Math.abs(diffDays)}d past due`, urgent: true };
  if (diffDays === 0) return { label: formatted, sub: 'Due today', urgent: true };
  return { label: formatted, sub: `${diffDays}d remaining`, urgent: diffDays <= 7 };
}

function getStatusBadgeClass(status) {
  switch ((status || '').toUpperCase()) {
    case 'IN_PROGRESS':
      return { cls: 'badge-success', label: 'In Progress' };
    case 'RECRUITING':
      return { cls: 'badge-primary', label: 'Recruiting' };
    case 'COMPLETED':
      return { cls: 'badge-gray', label: 'Completed' };
    default:
      return { cls: 'badge-gray', label: status || 'Active' };
  }
}

export default function AdminPage() {
  const [candidates, setCandidates] = useState([]);
  const [projects, setProjects] = useState([]);
  const [summary, setSummary] = useState({
    totalProjects: 0,
    ongoingCount: 0,
    inProgressCount: 0,
    recruitingCount: 0,
    completedCount: 0,
    totalActiveMembers: 0,
    totalContributions: 0,
  });
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [projectSearch, setProjectSearch] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState(null);

  useEffect(() => {
    async function loadAdminData() {
      try {
        const [historyRes, matchRes] = await Promise.all([
          fetch('/api/admin/projects', { cache: 'no-store' }).then(r => r.json()),
          fetch('/api/projects/proj-teamsync/matches').then(r => r.json()),
        ]);

        if (historyRes.projects) setProjects(historyRes.projects);
        if (historyRes.summary) setSummary(historyRes.summary);
        if (matchRes.recommendations) {
          const all = matchRes.recommendations.flatMap(r => r.members);
          const map = new Map();
          all.forEach(m => map.set(m.id, m));
          setCandidates(Array.from(map.values()));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadAdminData();
  }, []);

  const filteredProjects = useMemo(() => {
    return projects.filter(p => {
      if (statusFilter === 'ONGOING' && !p.isOngoing) return false;
      if (statusFilter === 'IN_PROGRESS' && p.status !== 'IN_PROGRESS') return false;
      if (statusFilter === 'RECRUITING' && p.status !== 'RECRUITING') return false;
      if (statusFilter === 'COMPLETED' && p.status !== 'COMPLETED') return false;

      if (projectSearch.trim()) {
        const q = projectSearch.toLowerCase();
        const matchesTitle = (p.title || '').toLowerCase().includes(q);
        const matchesCat = (p.category || '').toLowerCase().includes(q);
        const matchesOwner = (p.owner?.name || '').toLowerCase().includes(q);
        if (!matchesTitle && !matchesCat && !matchesOwner) return false;
      }
      return true;
    });
  }, [projects, statusFilter, projectSearch]);

  const selectedProject = useMemo(
    () => projects.find(p => p.id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const maxMemberPoints = useMemo(() => {
    if (!selectedProject || !selectedProject.members?.length) return 1;
    return Math.max(1, ...selectedProject.members.map(m => Number(m.contributionPoints || 0)));
  }, [selectedProject]);

  return (
    <div style={{ padding: '28px 0 64px 0' }}>
      <div className="container">
        {/* Header */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          paddingBottom: '18px',
          borderBottom: '1px solid var(--border-light)',
          marginBottom: '20px',
        }}>
          <div>
            <h1 style={{ fontSize: '1.55rem', fontWeight: '700', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
              Team Owner &amp; Project History
            </h1>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '3px' }}>
              Track how many projects are ongoing and inspect members, deadlines, and team contributions.
            </p>
          </div>

          <Link href="/projects/new" className="btn btn-primary">
            <Plus size={15} />
            <span>New Project</span>
          </Link>
        </div>

        {/* Unified 4-Column Summary Strip */}
        <div
          className="card"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            marginBottom: '22px',
            overflow: 'hidden',
          }}
        >
          {[
            {
              label: 'Ongoing Projects',
              value: loading ? '—' : `${summary.ongoingCount}`,
              sub: `${summary.inProgressCount} in progress · ${summary.recruitingCount} recruiting`,
              accent: true,
            },
            {
              label: 'Enrolled Members',
              value: loading ? '—' : `${summary.totalActiveMembers}`,
              sub: 'Active across ongoing teams',
            },
            {
              label: 'Contribution Logs',
              value: loading ? '—' : `${summary.totalContributions}`,
              sub: 'Recorded task & work updates',
            },
            {
              label: 'Student Pool',
              value: `${candidates.length > 0 ? candidates.length : 23}`,
              sub: 'Profiles available for matching',
            },
          ].map((stat, idx) => (
            <div key={stat.label} style={{ padding: '16px 20px', borderRight: idx < 3 ? '1px solid var(--border-light)' : 'none' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {stat.label}
              </div>
              <div className="tabular-nums" style={{ fontSize: '1.5rem', fontWeight: '700', color: stat.accent ? 'var(--primary)' : 'var(--text-primary)', marginTop: '4px' }}>
                {stat.value}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{stat.sub}</div>
            </div>
          ))}
        </div>

        {/* PROJECT HISTORY & ONGOING PROJECTS */}
        <div className="card" style={{ padding: '20px', marginBottom: '24px' }}>
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '16px',
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <History size={17} color="var(--primary)" />
                <h2 style={{ fontSize: '1.05rem', fontWeight: '600' }}>Project History</h2>
                <span className="badge badge-primary tabular-nums">{summary.ongoingCount} ongoing</span>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Select any project to view its title, member roster, deadline, and contributions.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { key: 'ALL', label: `All (${projects.length})` },
                { key: 'ONGOING', label: `Ongoing (${summary.ongoingCount})` },
                { key: 'IN_PROGRESS', label: `In Progress (${summary.inProgressCount})` },
                { key: 'RECRUITING', label: `Recruiting (${summary.recruitingCount})` },
                ...(summary.completedCount > 0 ? [{ key: 'COMPLETED', label: `Completed (${summary.completedCount})` }] : []),
              ].map(tab => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`btn ${statusFilter === tab.key ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '5px 11px', fontSize: '0.78rem' }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ position: 'relative', marginBottom: '16px' }}>
            <Search size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
            <input
              type="text"
              placeholder="Search projects by title, category, or owner..."
              value={projectSearch}
              onChange={e => setProjectSearch(e.target.value)}
              style={{ paddingLeft: '34px' }}
            />
          </div>

          {loading ? (
            <div style={{ padding: '36px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              Loading project history...
            </div>
          ) : filteredProjects.length === 0 ? (
            <div style={{ padding: '32px 16px', textAlign: 'center', backgroundColor: 'var(--bg-page)', borderRadius: '6px', border: '1px dashed var(--border-medium)', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              No projects match this filter.
            </div>
          ) : (
            <div
              className={selectedProject ? 'admin-history-split' : 'admin-history-full'}
              style={{
                display: 'grid',
                gridTemplateColumns: selectedProject ? 'minmax(290px, 1fr) minmax(340px, 1.35fr)' : '1fr',
                gap: '16px',
                alignItems: 'start',
              }}
            >
              {/* Clickable Project List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '600px', overflowY: 'auto', paddingRight: '2px' }}>
                {filteredProjects.map(project => {
                  const isSelected = project.id === selectedProjectId;
                  const badge = getStatusBadgeClass(project.status);
                  const deadlineInfo = getDeadlineMeta(project.deadline);

                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => setSelectedProjectId(prev => (prev === project.id ? null : project.id))}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '13px 14px',
                        borderRadius: '6px',
                        border: isSelected ? '1.5px solid var(--primary)' : '1px solid var(--border-light)',
                        backgroundColor: isSelected ? 'var(--primary-light)' : '#ffffff',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span className="badge badge-gray">{project.category}</span>
                          <span className={`badge ${badge.cls}`}>{badge.label}</span>
                        </div>
                        <ChevronRight
                          size={15}
                          color={isSelected ? 'var(--primary)' : 'var(--text-light)'}
                          style={{ transform: isSelected ? 'rotate(90deg)' : 'none', transition: 'transform 120ms ease' }}
                        />
                      </div>

                      <div style={{ fontWeight: '600', fontSize: '0.92rem', color: 'var(--text-primary)', marginBottom: '8px', lineHeight: 1.35 }}>
                        {project.title}
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '0.76rem', color: 'var(--text-secondary)' }} className="tabular-nums">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Users size={12} /> {project.memberCount}/{project.expectedTeamSize} members
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Calendar size={12} /> {deadlineInfo.label}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Award size={12} /> {project.contributionStats.totalPoints} pts ({project.contributionStats.totalEvents})
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Project Detail Inspector */}
              {selectedProject && (
                <div style={{
                  border: '1px solid var(--border-medium)',
                  borderRadius: '8px',
                  backgroundColor: '#ffffff',
                  padding: '20px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '12px' }}>
                    <div>
                      <div style={{ display: 'flex', gap: '6px', marginBottom: '6px' }}>
                        <span className="badge badge-gray">{selectedProject.category}</span>
                        <span className={`badge ${getStatusBadgeClass(selectedProject.status).cls}`}>
                          {getStatusBadgeClass(selectedProject.status).label}
                        </span>
                      </div>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: 'var(--text-primary)', lineHeight: 1.3 }}>
                        {selectedProject.title}
                      </h3>
                      {selectedProject.owner && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginTop: '7px', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                          <UserAvatar user={selectedProject.owner} size={20} />
                          <span>Owner: <strong>{selectedProject.owner.name}</strong></span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedProjectId(null)}
                      style={{ padding: '5px', borderRadius: '6px', backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }}
                      title="Close details"
                    >
                      <X size={15} />
                    </button>
                  </div>

                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '16px' }}>
                    {selectedProject.description}
                  </p>

                  {/* 4 Key Details */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                    gap: '10px',
                    marginBottom: '18px',
                  }} className="tabular-nums">
                    <div style={{ padding: '10px 12px', borderRadius: '6px', backgroundColor: 'var(--bg-page)', border: '1px solid var(--border-light)' }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Members</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--primary)', marginTop: '2px' }}>
                        {selectedProject.memberCount} Members
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Target {selectedProject.expectedTeamSize}</div>
                    </div>

                    <div style={{ padding: '10px 12px', borderRadius: '6px', backgroundColor: 'var(--bg-page)', border: '1px solid var(--border-light)' }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Deadline</div>
                      <div style={{ fontSize: '0.96rem', fontWeight: '700', marginTop: '4px' }}>
                        {getDeadlineMeta(selectedProject.deadline).label}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: getDeadlineMeta(selectedProject.deadline).urgent ? 'var(--warning)' : 'var(--text-muted)' }}>
                        {getDeadlineMeta(selectedProject.deadline).sub || 'Scheduled'}
                      </div>
                    </div>

                    <div style={{ padding: '10px 12px', borderRadius: '6px', backgroundColor: 'var(--bg-page)', border: '1px solid var(--border-light)' }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Contributions</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--success)', marginTop: '2px' }}>
                        {selectedProject.contributionStats.totalPoints} pts
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {selectedProject.contributionStats.totalEvents} events
                      </div>
                    </div>

                    <div style={{ padding: '10px 12px', borderRadius: '6px', backgroundColor: 'var(--bg-page)', border: '1px solid var(--border-light)' }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Tasks</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: '700', marginTop: '2px' }}>
                        {selectedProject.taskStats.completed}/{selectedProject.taskStats.total}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {selectedProject.taskStats.completionPercent}% done
                      </div>
                    </div>
                  </div>

                  {/* Members & Contribution Share */}
                  <div style={{ marginBottom: '18px' }}>
                    <h4 style={{ fontSize: '0.86rem', fontWeight: '600', marginBottom: '8px' }}>
                      Members &amp; Contribution Share ({selectedProject.memberCount})
                    </h4>

                    {selectedProject.members.length === 0 ? (
                      <div style={{ padding: '12px', borderRadius: '6px', backgroundColor: 'var(--bg-page)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        No members enrolled yet.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {selectedProject.members.map(m => {
                          const barWidth = Math.round((m.contributionPoints / maxMemberPoints) * 100);
                          return (
                            <div key={m.userId} style={{ padding: '9px 12px', borderRadius: '6px', border: '1px solid var(--border-light)' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '5px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <UserAvatar user={m.user} size={26} />
                                  <div>
                                    <div style={{ fontWeight: '600', fontSize: '0.84rem' }}>{m.user?.name}</div>
                                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                      {m.role} · {m.tasksCompleted} tasks completed
                                    </div>
                                  </div>
                                </div>
                                <span className="badge badge-gray tabular-nums">
                                  {m.contributionPoints} pts ({m.contributionCount})
                                </span>
                              </div>
                              <div style={{ height: '4px', borderRadius: '2px', backgroundColor: 'var(--bg-subtle)', overflow: 'hidden' }}>
                                <div style={{ height: '100%', width: `${m.contributionPoints > 0 ? Math.max(8, barWidth) : 0}%`, backgroundColor: 'var(--primary)' }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Contribution Log */}
                  <div style={{ marginBottom: '16px' }}>
                    <h4 style={{ fontSize: '0.86rem', fontWeight: '600', marginBottom: '8px' }}>
                      Contribution Log
                    </h4>

                    {selectedProject.contributionStats.history.length === 0 ? (
                      <div style={{ padding: '12px', borderRadius: '6px', backgroundColor: 'var(--bg-page)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        No contributions logged yet.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', maxHeight: '220px', overflowY: 'auto' }}>
                        {selectedProject.contributionStats.history.map((evt, idx) => (
                          <div
                            key={`${evt.id}-${idx}`}
                            style={{
                              padding: '9px 11px',
                              borderRadius: '6px',
                              border: idx === 0 ? '1px solid var(--primary-border)' : '1px solid var(--border-light)',
                              backgroundColor: idx === 0 ? 'var(--primary-light)' : '#ffffff',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'flex-start',
                              gap: '8px',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', flex: 1 }}>
                              <UserAvatar user={evt.user} size={24} />
                              <div>
                                <div style={{ fontWeight: '600', fontSize: '0.8rem' }}>
                                  {idx === 0 && <span style={{ color: 'var(--primary)', marginRight: '6px' }}>LATEST ·</span>}
                                  {evt.title}
                                </div>
                                {evt.details && (
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{evt.details}</div>
                                )}
                                <div style={{ fontSize: '0.69rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                  {evt.user?.name || 'Teammate'} · {formatRelativeTime(evt.timestamp)}
                                </div>
                              </div>
                            </div>
                            <span className="badge badge-gray tabular-nums">+{evt.weight} pts</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', borderTop: '1px solid var(--border-light)', paddingTop: '12px' }}>
                    <Link href={`/projects/${selectedProject.id}`} className="btn btn-secondary" style={{ fontSize: '0.78rem', padding: '6px 12px' }}>
                      <span>Project Details</span>
                      <ArrowUpRight size={13} />
                    </Link>
                    {selectedProject.teams?.[0] && (
                      <Link href={`/teams/${selectedProject.teams[0].id}`} className="btn btn-primary" style={{ fontSize: '0.78rem', padding: '6px 12px' }}>
                        <CheckSquare size={13} />
                        <span>Open Workspace</span>
                      </Link>
                    )}
                    <Link href={`/projects/${selectedProject.id}/matches`} className="btn btn-secondary" style={{ fontSize: '0.78rem', padding: '6px 12px' }}>
                      <span>Match Candidates</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Student Cohort Table */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid var(--border-light)', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <h2 style={{ fontSize: '1rem', fontWeight: '600' }}>Student Cohort Roster</h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Profiles available for project matching</p>
            </div>
            <span className="badge badge-gray tabular-nums">{candidates.length} students</span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-light)', textAlign: 'left', color: 'var(--text-muted)', backgroundColor: '#fafaf9' }}>
                  <th style={{ padding: '10px 16px', fontWeight: '500' }}>Student</th>
                  <th style={{ padding: '10px 12px', fontWeight: '500' }}>Department</th>
                  <th style={{ padding: '10px 12px', fontWeight: '500' }}>Year</th>
                  <th style={{ padding: '10px 12px', fontWeight: '500' }}>Availability</th>
                  <th style={{ padding: '10px 12px', fontWeight: '500' }}>Top Skills</th>
                  <th style={{ padding: '10px 16px', fontWeight: '500' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map(c => (
                  <tr key={c.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '10px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                        <UserAvatar user={c} size={28} />
                        <div>
                          <div style={{ fontWeight: '600' }}>{c.name}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{c.email}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '10px 12px' }}>{c.studentProfile?.department}</td>
                    <td style={{ padding: '10px 12px' }} className="tabular-nums">Year {c.studentProfile?.academicYear}</td>
                    <td style={{ padding: '10px 12px' }} className="tabular-nums">{c.studentProfile?.weeklyAvailabilityHours || 15}h/wk</td>
                    <td style={{ padding: '10px 12px' }}>
                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {(c.userSkills || []).slice(0, 3).map((s, i) => (
                          <span key={i} className="badge badge-gray" style={{ fontSize: '0.7rem' }}>
                            {s.skill?.name || s.skillName} (L{s.proficiencyLevel})
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: '10px 16px' }}>
                      <span className="badge badge-success">Active</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <style jsx>{`
        @media (max-width: 900px) {
          .admin-history-split {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}

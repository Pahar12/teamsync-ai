'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import {
  Users,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react';

export default function ProjectDetailsPage({ params }) {
  const unwrappedParams = use(params);
  const projectId = unwrappedParams.id;

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/projects/${projectId}`, { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        if (data.project) setProject(data.project);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [projectId]);

  if (loading) {
    return (
      <div className="container" style={{ padding: '56px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        Loading project details...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="container" style={{ padding: '56px 0', textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: '600' }}>Project not found</h2>
        <Link href="/projects" className="btn btn-primary" style={{ marginTop: '14px' }}>Return to Projects</Link>
      </div>
    );
  }

  let milestones = [];
  if (typeof project.milestones === 'string') {
    try { milestones = JSON.parse(project.milestones); } catch { milestones = []; }
  } else if (Array.isArray(project.milestones)) {
    milestones = project.milestones;
  }

  return (
    <div style={{ padding: '28px 0 64px 0' }}>
      <div className="container">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
          <Link href="/projects" style={{ color: 'var(--text-secondary)' }}>Projects</Link>
          <span>/</span>
          <span style={{ color: 'var(--text-primary)', fontWeight: '500' }}>{project.title}</span>
        </div>

        {/* Project Header */}
        <div className="card" style={{ padding: '24px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', marginBottom: '20px' }}>
            <div style={{ maxWidth: '760px' }}>
              <div style={{ display: 'flex', gap: '6px', marginBottom: '10px' }}>
                <span className="badge badge-gray">{project.category}</span>
                <span className={`badge ${project.status === 'IN_PROGRESS' ? 'badge-success' : 'badge-primary'}`}>
                  {project.status}
                </span>
              </div>
              <h1 style={{ fontSize: '1.6rem', fontWeight: '700', letterSpacing: '-0.02em', color: 'var(--text-primary)', marginBottom: '8px' }}>
                {project.title}
              </h1>
              <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {project.description}
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <a
                href={`/projects/${project.id}/matches`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                title="Open Intelligent Team Match Analysis in new tab"
              >
                <SlidersHorizontal size={15} />
                <span>Run Match Analysis ↗</span>
              </a>
              {project.teams?.length > 0 && (
                <Link href={`/teams/${project.teams[0].id}`} className="btn btn-secondary">
                  <Users size={15} />
                  <span>Open Team Workspace</span>
                </Link>
              )}
            </div>
          </div>

          {/* Key Metadata Strip */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: '16px',
            borderTop: '1px solid var(--border-light)',
            paddingTop: '16px',
          }}>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>Target Team Size</div>
              <div style={{ fontSize: '1.05rem', fontWeight: '600', marginTop: '2px' }} className="tabular-nums">{project.expectedTeamSize} students</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>Weekly Sync</div>
              <div style={{ fontSize: '1.05rem', fontWeight: '600', marginTop: '2px' }} className="tabular-nums">{project.weeklyMeetingHours} hrs / week</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>Est. Workload</div>
              <div style={{ fontSize: '1.05rem', fontWeight: '600', marginTop: '2px' }} className="tabular-nums">{project.workloadHours} total hrs</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>Deadline</div>
              <div style={{ fontSize: '1.05rem', fontWeight: '600', marginTop: '2px' }} className="tabular-nums">
                {new Date(project.deadline).toLocaleDateString()}
              </div>
            </div>
          </div>
        </div>

        {/* 2-Column Requirements & Milestones */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
          <div className="card" style={{ padding: '20px' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '14px' }}>Required Skills &amp; Roles</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {(project.requirements || []).map((req, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 12px',
                    backgroundColor: 'var(--bg-page)',
                    border: '1px solid var(--border-light)',
                    borderRadius: '6px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: '600', fontSize: '0.88rem' }}>{req.skill?.name || req.skillName}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Role: {req.roleName || 'Contributor'}</div>
                  </div>
                  <span className="badge badge-gray tabular-nums">
                    Min Level {req.minProficiency}/5
                  </span>
                </div>
              ))}
              {(!project.requirements || project.requirements.length === 0) && (
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>No specific skill requirements listed.</div>
              )}
            </div>
          </div>

          <div className="card" style={{ padding: '20px' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '14px' }}>Milestones</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {milestones.map((m, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 12px',
                    border: '1px solid var(--border-light)',
                    borderRadius: '6px',
                  }}
                >
                  <CheckCircle2 size={16} style={{ color: m.completed ? 'var(--success)' : 'var(--text-light)', flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '500', fontSize: '0.86rem', color: 'var(--text-primary)' }}>{m.title}</div>
                    {m.dueDate && <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Due {m.dueDate}</div>}
                  </div>
                  <span className={`badge ${m.completed ? 'badge-success' : 'badge-gray'}`}>
                    {m.completed ? 'Completed' : 'Pending'}
                  </span>
                </div>
              ))}
              {milestones.length === 0 && (
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>No milestones defined yet.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FolderKanban,
  Search,
  Users,
  Plus,
  Calendar,
  SlidersHorizontal,
} from 'lucide-react';

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const CATEGORIES = ['ALL', 'Web Development', 'AI/ML', 'FinTech', 'IoT'];

  useEffect(() => {
    async function loadProjects() {
      try {
        setLoading(true);
        const url = `/api/projects?category=${selectedCategory}${search ? `&search=${encodeURIComponent(search)}` : ''}`;
        const res = await fetch(url, { cache: 'no-store' });
        const data = await res.json();
        setProjects(data.projects || []);
      } catch (err) {
        console.error('Error loading projects:', err);
      } finally {
        setLoading(false);
      }
    }
    loadProjects();
  }, [selectedCategory, search]);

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
          paddingBottom: '20px',
          borderBottom: '1px solid var(--border-light)',
          marginBottom: '20px',
        }}>
          <div>
            <h1 style={{ fontSize: '1.55rem', fontWeight: '700', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
              Projects Directory
            </h1>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '3px' }}>
              Browse active student projects, required skills, and candidate match scores.
            </p>
          </div>

          <Link href="/projects/new" className="btn btn-primary">
            <Plus size={15} />
            <span>New Project</span>
          </Link>
        </div>

        {/* Filter Toolbar */}
        <div className="card" style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
          padding: '12px 16px',
        }}>
          <div style={{ position: 'relative', flex: '1 1 240px' }}>
            <Search size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
            <input
              type="text"
              placeholder="Search projects by title or description..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: '34px' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`btn ${selectedCategory === cat ? 'btn-primary' : 'btn-secondary'}`}
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              >
                {cat === 'ALL' ? 'All Domains' : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Projects List / Grid */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '56px 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Loading projects...
          </div>
        ) : projects.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
            <FolderKanban size={32} color="var(--text-light)" style={{ margin: '0 auto 10px auto' }} />
            <h3 style={{ fontSize: '1rem', fontWeight: '600' }}>No matching projects</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>
              Try clearing your search or selecting another category.
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
            {projects.map(project => (
              <div
                key={project.id}
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  padding: '18px 20px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span className="badge badge-gray">{project.category}</span>
                  <span className={`badge ${project.status === 'IN_PROGRESS' ? 'badge-success' : 'badge-primary'}`}>
                    {project.status}
                  </span>
                </div>

                <h3 style={{ fontSize: '1.05rem', fontWeight: '600', lineHeight: 1.35, marginBottom: '6px', color: 'var(--text-primary)' }}>
                  <Link href={`/projects/${project.id}`}>
                    {project.title}
                  </Link>
                </h3>

                <p style={{
                  fontSize: '0.84rem',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.5,
                  marginBottom: '14px',
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}>
                  {project.description}
                </p>

                <div style={{ marginBottom: '14px' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>
                    Required Skills
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                    {(project.requirements || []).slice(0, 4).map((r, i) => (
                      <span key={i} className="badge badge-gray" style={{ fontSize: '0.72rem' }}>
                        {r.skill?.name || r.skillName} (L{r.minProficiency}+)
                      </span>
                    ))}
                    {(!project.requirements || project.requirements.length === 0) && (
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Open competencies</span>
                    )}
                  </div>
                </div>

                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.78rem',
                  color: 'var(--text-muted)',
                  borderTop: '1px solid var(--border-light)',
                  paddingTop: '12px',
                  marginTop: 'auto',
                }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }} className="tabular-nums">
                    <Users size={13} />
                    Team Size: {project.expectedTeamSize}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }} className="tabular-nums">
                    <Calendar size={13} />
                    {project.weeklyMeetingHours}h/wk sync
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '12px' }}>
                  <Link href={`/projects/${project.id}`} className="btn btn-secondary" style={{ fontSize: '0.8rem', padding: '7px 10px' }}>
                    Details
                  </Link>
                  <a
                    href={`/projects/${project.id}/matches`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary"
                    style={{ fontSize: '0.8rem', padding: '7px 10px' }}
                    title="Open Intelligent Match in new tab"
                  >
                    <SlidersHorizontal size={13} />
                    <span>Find Matches ↗</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

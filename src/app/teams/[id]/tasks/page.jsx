'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import {
  Users,
  CheckSquare,
  BarChart3,
  Scale,
  Plus,
  RefreshCw,
  FolderKanban,
} from 'lucide-react';
import KanbanBoard from '@/components/tasks/KanbanBoard';

export default function TeamTasksPage({ params }) {
  const unwrappedParams = use(params);
  const teamId = unwrappedParams.id;

  const [team, setTeam] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchTeamData = async () => {
    try {
      const [teamRes, meRes] = await Promise.all([
        fetch(`/api/teams/${teamId}`).then(r => r.json()),
        fetch('/api/auth/me').then(r => r.json()),
      ]);

      if (teamRes.team) setTeam(teamRes.team);
      if (meRes.user) setCurrentUser(meRes.user);
    } catch (err) {
      console.error('Error fetching team tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeamData();
  }, [teamId]);

  if (loading) {
    return (
      <div className="container" style={{ padding: '60px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
        Loading team Kanban tasks...
      </div>
    );
  }

  if (!team) {
    return (
      <div className="container" style={{ padding: '60px 0', textAlign: 'center' }}>
        <h2>Team not found</h2>
        <Link href="/projects" className="btn btn-primary" style={{ marginTop: '16px' }}>Return to Projects</Link>
      </div>
    );
  }

  return (
    <div style={{ padding: '40px 0 80px 0' }}>
      <div className="container">
        {/* Navigation Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
          <Link href="/projects">Projects</Link>
          <span>/</span>
          <Link href={`/teams/${team.id}`}>{team.name}</Link>
          <span>/</span>
          <span style={{ color: 'var(--primary)', fontWeight: '600' }}>Tasks & Milestones</span>
        </div>

        {/* Workspace Subnav Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px', marginBottom: '32px' }}>
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: '800', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
              {team.name} — Task Execution
            </h1>
            <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Project: {team.project?.title}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <Link href={`/teams/${team.id}`} className="btn btn-secondary" style={{ padding: '9px 16px' }}>
              <Users size={16} />
              <span>Overview</span>
            </Link>
            <Link href={`/teams/${team.id}/tasks`} className="btn btn-primary" style={{ padding: '9px 16px' }}>
              <CheckSquare size={16} />
              <span>Kanban Tasks</span>
            </Link>
            <Link href={`/teams/${team.id}/analytics`} className="btn btn-secondary" style={{ padding: '9px 16px' }}>
              <BarChart3 size={16} />
              <span>Analytics</span>
            </Link>
            <Link href={`/teams/${team.id}/feedback`} className="btn btn-secondary" style={{ padding: '9px 16px' }}>
              <Scale size={16} />
              <span>Disputes & Feedback</span>
            </Link>
          </div>
        </div>

        {/* Embedded Kanban Board */}
        <KanbanBoard team={team} currentUser={currentUser} onRefresh={fetchTeamData} />
      </div>
    </div>
  );
}

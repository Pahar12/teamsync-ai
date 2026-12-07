'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Logo from '../common/Logo';

export default function Footer() {
  const pathname = usePathname();

  if (pathname === '/login' || pathname === '/register') {
    return null;
  }

  return (
    <footer style={{
      borderTop: '1px solid var(--border-light)',
      backgroundColor: 'var(--bg-subtle)',
      padding: '36px 0 24px 0',
      marginTop: 'auto',
    }}>
      <div className="container">
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '28px',
          marginBottom: '28px',
        }}>
          <div>
            <div style={{ marginBottom: '10px' }}>
              <Logo size={24} textSize="1rem" />
            </div>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: '280px' }}>
              Team formation, skill matching, Kanban task tracking, and contribution history for university capstone projects.
            </p>
          </div>

          <div>
            <h4 style={{ fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: '10px' }}>
              Workspace
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              <li><Link href="/projects">Projects Directory</Link></li>
              <li><Link href="/projects/proj-teamsync/matches">Match Simulator</Link></li>
              <li><Link href="/teams/team-alpha/tasks">Task Kanban Board</Link></li>
              <li><Link href="/teams/team-alpha/analytics">Team Analytics</Link></li>
              <li><Link href="/teams/team-alpha/feedback">Peer Reviews</Link></li>
            </ul>
          </div>

          <div>
            <h4 style={{ fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: '10px' }}>
              Account &amp; Oversight
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              <li><Link href="/projects/new">Create Project</Link></li>
              <li><Link href="/dashboard">My Dashboard</Link></li>
              <li><Link href="/profile">Student Profile</Link></li>
              <li><Link href="/admin">Team Owner Hub</Link></li>
              <li><Link href="/settings">Settings</Link></li>
            </ul>
          </div>
        </div>

        <div style={{
          borderTop: '1px solid var(--border-light)',
          paddingTop: '16px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '0.78rem',
          color: 'var(--text-muted)',
          gap: '12px',
        }}>
          <div>TeamSync — Capstone Team Formation &amp; Project Collaboration</div>
          <div style={{ display: 'flex', gap: '16px' }}>
            <Link href="/projects">Projects</Link>
            <Link href="/login">Sign In</Link>
            <Link href="/register">Create Account</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

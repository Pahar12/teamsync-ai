'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  Users,
  FolderKanban,
  SlidersHorizontal,
  LayoutDashboard,
  ShieldCheck,
  LogIn,
  UserPlus,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import Logo from '../common/Logo';
import UserAvatar from '../common/UserAvatar';
import NotificationDropdown from './NotificationDropdown';

const SESSION_CACHE_KEY = 'teamsync_user_ui';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadSession = useCallback(async (retryCount = 0) => {
    try {
      const res = await fetch('/api/auth/me', {
        cache: 'no-store',
        credentials: 'same-origin',
      });

      if (!res.ok) {
        if (retryCount < 1) {
          setTimeout(() => loadSession(retryCount + 1), 400);
          return;
        }
        setLoading(false);
        return;
      }

      const data = await res.json();
      if (data.authenticated && data.user) {
        setUser(data.user);
        try {
          sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify({
            id: data.user.id,
            name: data.user.name,
            email: data.user.email,
            role: data.user.role,
            avatarUrl: data.user.avatarUrl || null,
          }));
        } catch {}
      } else if (data.authenticated === false) {
        setUser(null);
        try {
          sessionStorage.removeItem(SESSION_CACHE_KEY);
        } catch {}
      }
      setLoading(false);
    } catch {
      if (retryCount < 1) {
        setTimeout(() => loadSession(retryCount + 1), 400);
        return;
      }
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const cached = sessionStorage.getItem(SESSION_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.id) {
          setUser(prev => prev || parsed);
          setLoading(false);
        }
      }
    } catch {}
    loadSession(0);
  }, [pathname, loadSession]);

  useEffect(() => {
    const handleUserUpdated = (e) => {
      if (e.detail) {
        setUser(e.detail);
        try {
          sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify({
            id: e.detail.id,
            name: e.detail.name,
            email: e.detail.email,
            role: e.detail.role,
            avatarUrl: e.detail.avatarUrl || null,
          }));
        } catch {}
      } else {
        loadSession(0);
      }
    };
    window.addEventListener('teamsync-user-updated', handleUserUpdated);
    return () => window.removeEventListener('teamsync-user-updated', handleUserUpdated);
  }, [loadSession]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (err) {
      console.error(err);
    } finally {
      try {
        sessionStorage.removeItem(SESSION_CACHE_KEY);
      } catch {}
      setUser(null);
      setMobileMenuOpen(false);
      router.push('/login');
      router.refresh();
    }
  };

  if (pathname === '/login' || pathname === '/register') {
    return null;
  }

  const navLinks = [
    {
      label: 'Projects',
      href: '/projects',
      icon: FolderKanban,
      active: pathname.startsWith('/projects') && !pathname.includes('/matches'),
    },
    {
      label: 'Match Simulator',
      href: '/projects/proj-teamsync/matches',
      icon: SlidersHorizontal,
      active: pathname.includes('/matches'),
    },
    {
      label: 'Team Workspace',
      href: '/teams/team-alpha',
      icon: Users,
      active: pathname.startsWith('/teams'),
    },
    {
      label: 'Team Owner',
      href: '/admin',
      icon: ShieldCheck,
      active: pathname.startsWith('/admin'),
    },
    ...(user
      ? [
          {
            label: 'Dashboard',
            href: '/dashboard',
            icon: LayoutDashboard,
            active: pathname === '/dashboard',
          },
        ]
      : []),
  ];

  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 50,
      backgroundColor: 'var(--bg-card)',
      borderBottom: '1px solid var(--border-light)',
      width: '100%',
    }}>
      <div style={{
        width: '100%',
        maxWidth: 'var(--max-width-content)',
        margin: '0 auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: '58px',
        padding: '0 24px',
        boxSizing: 'border-box',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '28px' }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
            <Logo size={26} textSize="1rem" />
          </Link>

          <nav style={{ display: 'flex', alignItems: 'center', gap: '4px' }} className="desktop-nav">
            {navLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`nav-link ${link.active ? 'active' : ''}`}
                  style={{
                    fontSize: '0.84rem',
                    padding: '6px 10px',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    whiteSpace: 'nowrap',
                    fontWeight: link.active ? '600' : '500',
                    color: link.active ? 'var(--text-primary)' : 'var(--text-secondary)',
                    backgroundColor: link.active ? 'var(--bg-subtle)' : 'transparent',
                  }}
                >
                  <Icon size={15} strokeWidth={1.8} style={{ color: link.active ? 'var(--primary)' : 'currentColor' }} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Auth Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          {user ? (
            <div className="desktop-auth" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <NotificationDropdown />

              <Link
                href="/profile"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '4px 10px 4px 5px',
                  borderRadius: '6px',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-light)',
                  color: 'var(--text-primary)',
                  fontWeight: '500',
                  fontSize: '0.82rem',
                }}
              >
                <UserAvatar user={user} size={22} />
                <span>{user.name.split(' ')[0]}</span>
                <span style={{
                  fontSize: '0.66rem',
                  fontWeight: '600',
                  color: 'var(--text-muted)',
                  background: 'var(--bg-subtle)',
                  padding: '2px 5px',
                  borderRadius: '4px',
                }}>
                  {user.role === 'PROJECT_OWNER' ? 'OWNER' : user.role}
                </span>
              </Link>

              <button
                onClick={handleLogout}
                className="btn btn-secondary"
                style={{
                  padding: '6px 11px',
                  fontSize: '0.8rem',
                  borderRadius: '6px',
                  gap: '5px',
                }}
                title="Sign Out"
              >
                <LogOut size={13} />
                <span>Sign Out</span>
              </button>
            </div>
          ) : !loading ? (
            <div className="desktop-auth" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Link
                href="/login"
                className="btn btn-ghost"
                style={{ padding: '6px 12px', fontSize: '0.84rem' }}
              >
                <LogIn size={14} />
                <span>Sign In</span>
              </Link>

              <Link
                href="/register"
                className="btn btn-primary"
                style={{ padding: '6px 14px', fontSize: '0.84rem' }}
              >
                <UserPlus size={14} />
                <span>Create Account</span>
              </Link>
            </div>
          ) : (
            <div style={{ width: '110px', height: '30px', borderRadius: '6px', backgroundColor: 'var(--bg-subtle)' }} />
          )}

          {/* Compact Mobile Auth Bar (<= 768px) */}
          {user && (
            <div className="mobile-notif-btn" style={{ display: 'none', alignItems: 'center', gap: '8px' }}>
              <NotificationDropdown />
              <Link
                href="/profile"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 8px 4px 5px',
                  borderRadius: '6px',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-light)',
                  color: 'var(--text-primary)',
                  fontWeight: '500',
                  fontSize: '0.78rem',
                }}
                title={`${user.name} (${user.role})`}
              >
                <UserAvatar user={user} size={22} />
                <span>{user.name.split(' ')[0]}</span>
              </Link>
            </div>
          )}

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="mobile-menu-btn"
            style={{
              display: 'none',
              padding: '6px',
              borderRadius: '6px',
              color: 'var(--text-primary)',
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-light)',
            }}
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div style={{
          borderTop: '1px solid var(--border-light)',
          background: 'var(--bg-card)',
          padding: '12px 16px 20px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
        }}>
          {navLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  fontSize: '0.9rem',
                  fontWeight: link.active ? '600' : '500',
                  color: link.active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  backgroundColor: link.active ? 'var(--bg-subtle)' : 'transparent',
                }}
              >
                <Icon size={16} style={{ color: link.active ? 'var(--primary)' : 'currentColor' }} />
                <span>{link.label}</span>
              </Link>
            );
          })}

          <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '12px', marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {user ? (
              <>
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '9px 12px',
                    borderRadius: '6px',
                    background: 'var(--bg-page)',
                    border: '1px solid var(--border-light)',
                    color: 'var(--text-primary)',
                    fontWeight: '500',
                    fontSize: '0.875rem',
                  }}
                >
                  <UserAvatar user={user} size={24} />
                  <span>{user.name}</span>
                  <span className="badge badge-gray" style={{ marginLeft: 'auto', fontSize: '0.68rem' }}>
                    {user.role}
                  </span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="btn btn-secondary"
                  style={{ width: '100%', padding: '9px' }}
                >
                  <LogOut size={15} />
                  <span>Sign Out</span>
                </button>
              </>
            ) : !loading ? (
              <div style={{ display: 'flex', gap: '8px' }}>
                <Link
                  href="/login"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <LogIn size={15} />
                  <span>Sign In</span>
                </Link>
                <Link
                  href="/register"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <UserPlus size={15} />
                  <span>Create Account</span>
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      )}

      <style jsx global>{`
        @media (max-width: 1080px) {
          .desktop-nav {
            display: none !important;
          }
          .mobile-menu-btn {
            display: inline-flex !important;
          }
        }
        @media (max-width: 768px) {
          .desktop-auth {
            display: none !important;
          }
          .mobile-notif-btn {
            display: inline-flex !important;
          }
        }
      `}</style>
    </header>
  );
}

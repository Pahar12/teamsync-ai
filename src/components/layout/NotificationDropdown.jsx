'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  Clock,
  UserCheck,
  X,
  ExternalLink,
  Users,
  Award,
  Sparkles,
  ChevronRight,
  UserPlus,
} from 'lucide-react';
import UserAvatar from '../common/UserAvatar';

export default function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [activeTab, setActiveTab] = useState('all'); // 'all' or 'requests'
  const [loading, setLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const dropdownRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications', {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (!res.ok) return;
      const data = await res.json();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
      setPendingRequestsCount(data.pendingRequestsCount || 0);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  };

  // Initial fetch and dynamic polling every 12 seconds
  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(fetchNotifications, 12000);

    const handleFocus = () => fetchNotifications();
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleMarkAsRead = async (notificationId) => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId }),
      });
      setNotifications(prev =>
        prev.map(n => (n.id === notificationId ? { ...n, read: true } : n))
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAll: true }),
      });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDecision = async (requestId, teamId, decision) => {
    setActionLoadingId(requestId);
    try {
      const res = await fetch(`/api/teams/${teamId}/join-requests/${requestId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to process join request');
        return;
      }

      // Refresh notifications dynamically
      await fetchNotifications();
    } catch (err) {
      console.error('Error handling request decision:', err);
      alert('An error occurred while responding to the join request.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleInvitationDecision = async (invitationId, teamId, decision) => {
    setActionLoadingId(invitationId);
    try {
      const res = await fetch(`/api/teams/${teamId}/invitations/${invitationId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to process invitation response');
        return;
      }

      await fetchNotifications();
    } catch (err) {
      console.error('Error responding to invitation:', err);
      alert('An error occurred while responding to the invitation.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const formatTimeAgo = (dateString) => {
    if (!dateString) return '';
    const diff = (Date.now() - new Date(dateString).getTime()) / 1000;
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  const requestNotifications = notifications.filter(
    n => (n.type === 'JOIN_REQUEST' || n.type === 'PROJECT_INVITATION') && n.data?.status === 'PENDING'
  );

  const displayedNotifications = activeTab === 'requests'
    ? requestNotifications
    : notifications;

  return (
    <div style={{ position: 'relative' }} ref={dropdownRef}>
      {/* Bell Icon Button */}
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) fetchNotifications();
        }}
        style={{
          width: '34px',
          height: '34px',
          borderRadius: '6px',
          backgroundColor: isOpen ? 'var(--primary-light)' : '#ffffff',
          border: `1px solid ${isOpen ? 'var(--primary)' : 'var(--border-light)'}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: isOpen ? 'var(--primary)' : 'var(--text-secondary)',
          cursor: 'pointer',
          position: 'relative',
          transition: 'all var(--transition-fast)',
        }}
        title="Notifications"
        aria-label="View notifications"
      >
        <Bell size={16} />

        {/* Unread / Pending Notification Badge */}
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute',
            top: '-4px',
            right: '-4px',
            minWidth: '17px',
            height: '17px',
            padding: '0 4px',
            borderRadius: '9999px',
            backgroundColor: 'var(--primary)',
            color: '#ffffff',
            fontSize: '0.65rem',
            fontWeight: '700',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '2px solid #ffffff',
          }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Dropdown Pane */}
      {isOpen && (
        <div style={{
          position: 'absolute',
          top: '42px',
          right: '0',
          width: 'clamp(320px, 92vw, 420px)',
          maxHeight: '80vh',
          backgroundColor: '#ffffff',
          borderRadius: '8px',
          border: '1px solid var(--border-medium)',
          boxShadow: 'var(--shadow-lg)',
          zIndex: 100,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}>
          {/* Dropdown Header */}
          <div style={{
            padding: '16px 20px',
            borderBottom: '1px solid #e7e2da',
            backgroundColor: '#fbf9f6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontWeight: '800', fontSize: '1rem', color: '#1c1917' }}>
                Notifications
              </span>
              {unreadCount > 0 && (
                <span className="badge badge-primary" style={{ fontSize: '0.7rem', padding: '2px 7px' }}>
                  {unreadCount} new
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                style={{
                  fontSize: '0.775rem',
                  fontWeight: '600',
                  color: '#c25e38',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <CheckCheck size={14} />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          {/* Filter Tabs */}
          <div style={{
            display: 'flex',
            borderBottom: '1px solid #e7e2da',
            backgroundColor: '#ffffff',
          }}>
            <button
              onClick={() => setActiveTab('all')}
              style={{
                flex: 1,
                padding: '10px 14px',
                fontSize: '0.825rem',
                fontWeight: activeTab === 'all' ? '700' : '500',
                color: activeTab === 'all' ? '#c25e38' : '#78716c',
                borderBottom: activeTab === 'all' ? '2px solid #c25e38' : '2px solid transparent',
                background: 'none',
                cursor: 'pointer',
                textAlign: 'center',
              }}
            >
              All Notifications ({notifications.length})
            </button>

            <button
              onClick={() => setActiveTab('requests')}
              style={{
                flex: 1,
                padding: '10px 14px',
                fontSize: '0.825rem',
                fontWeight: activeTab === 'requests' ? '700' : '500',
                color: activeTab === 'requests' ? '#c25e38' : '#78716c',
                borderBottom: activeTab === 'requests' ? '2px solid #c25e38' : '2px solid transparent',
                background: 'none',
                cursor: 'pointer',
                textAlign: 'center',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <span>Join Requests</span>
              {pendingRequestsCount > 0 && (
                <span style={{
                  backgroundColor: '#c25e38',
                  color: '#ffffff',
                  fontSize: '0.65rem',
                  fontWeight: '800',
                  padding: '1px 6px',
                  borderRadius: '9999px',
                }}>
                  {pendingRequestsCount}
                </span>
              )}
            </button>
          </div>

          {/* Notifications Scroll List */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            maxHeight: '440px',
          }}>
            {displayedNotifications.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '40px 20px',
                color: '#78716c',
                fontSize: '0.85rem',
              }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  backgroundColor: '#f2eee6',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#a8a29e',
                  marginBottom: '10px',
                }}>
                  <Bell size={20} />
                </div>
                <div style={{ fontWeight: '600', color: '#1c1917', marginBottom: '2px' }}>
                  {activeTab === 'requests' ? 'No pending join requests' : 'You are all caught up!'}
                </div>
                <p style={{ fontSize: '0.8rem', color: '#78716c' }}>
                  {activeTab === 'requests'
                    ? 'When students request to join your teams, they will appear here.'
                    : 'Team updates, approvals, and milestone notices will appear here.'}
                </p>
              </div>
            ) : (
              displayedNotifications.map((notif) => {
                const isJoinRequest = notif.type === 'JOIN_REQUEST' && notif.data;
                const reqData = notif.data;
                const isPending = isJoinRequest && reqData?.status === 'PENDING';

                const isProjectInvitation = notif.type === 'PROJECT_INVITATION' && notif.data;
                const invData = notif.data;
                const isInvPending = isProjectInvitation && invData?.status === 'PENDING';

                return (
                  <div
                    key={notif.id}
                    style={{
                      padding: '14px',
                      borderRadius: '12px',
                      backgroundColor: notif.read ? '#ffffff' : '#fbf9f6',
                      border: `1px solid ${notif.read ? '#e7e2da' : '#f2cebe'}`,
                      boxShadow: notif.read ? 'none' : '0 2px 6px rgba(194, 94, 56, 0.05)',
                      transition: 'background-color 150ms ease',
                    }}
                  >
                    {/* Top Row: Title, Unread Indicator, Timestamp */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '8px',
                      marginBottom: '6px',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {!notif.read && (
                          <span style={{
                            width: '7px',
                            height: '7px',
                            borderRadius: '50%',
                            backgroundColor: '#c25e38',
                            flexShrink: 0,
                          }} />
                        )}
                        <span style={{
                          fontWeight: notif.read ? '600' : '700',
                          fontSize: '0.85rem',
                          color: '#1c1917',
                        }}>
                          {notif.title}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.725rem', color: '#a8a29e', whiteSpace: 'nowrap' }}>
                        {formatTimeAgo(notif.createdAt)}
                      </span>
                    </div>

                    {/* Standard notification message (if not a join request or invitation) */}
                    {!isJoinRequest && !isProjectInvitation && (
                      <div>
                        {notif.type === 'TASK_ASSIGNED' && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px', flexWrap: 'wrap' }}>
                            <span className="badge badge-primary" style={{ fontSize: '0.675rem', padding: '2px 7px' }}>
                              Work For You
                            </span>
                            {notif.data?.priority && (
                              <span className="badge badge-warning" style={{ fontSize: '0.675rem', padding: '2px 7px' }}>
                                {notif.data.priority}
                              </span>
                            )}
                          </div>
                        )}
                        <p style={{
                          fontSize: '0.825rem',
                          color: '#57534e',
                          lineHeight: 1.5,
                          marginBottom: notif.link ? '10px' : '0',
                        }}>
                          {notif.message}
                        </p>
                      </div>
                    )}

                    {/* Project Invitation View */}
                    {isProjectInvitation && (
                      <div style={{ marginTop: '6px' }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '10px',
                          borderRadius: '8px',
                          backgroundColor: '#f8f6f1',
                          marginBottom: '10px',
                        }}>
                          <div style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            backgroundColor: '#fbf0eb',
                            color: '#c25e38',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: '800',
                            fontSize: '0.9rem',
                            border: '1.5px solid #f2cebe',
                            flexShrink: 0,
                          }}>
                            {invData.inviterName ? invData.inviterName.charAt(0) : 'P'}
                          </div>

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{
                              fontWeight: '700',
                              fontSize: '0.85rem',
                              color: '#1c1917',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}>
                              {invData.inviterName}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#78716c' }}>
                              Invited role: <strong style={{ color: '#c25e38' }}>{invData.role || 'Engineer'}</strong>
                            </div>
                          </div>

                          <span
                            className="badge badge-primary"
                            title={invData.projectTitle || invData.teamName}
                            style={{
                              fontSize: '0.675rem',
                              maxWidth: '140px',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              flexShrink: 0,
                            }}
                          >
                            {invData.projectTitle || invData.teamName}
                          </span>
                        </div>

                        <p style={{
                          fontSize: '0.825rem',
                          color: '#57534e',
                          lineHeight: 1.5,
                          marginBottom: '10px',
                        }}>
                          {notif.message}
                        </p>

                        {/* Invitation Action Buttons */}
                        {isInvPending ? (
                          <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                            <button
                              onClick={() => handleInvitationDecision(invData.invitationId, invData.teamId, 'ACCEPT')}
                              disabled={actionLoadingId === invData.invitationId}
                              className="btn btn-primary"
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                fontSize: '0.8rem',
                                borderRadius: '8px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px',
                              }}
                            >
                              <Check size={14} />
                              <span>{actionLoadingId === invData.invitationId ? 'Joining...' : 'Accept & Join Team'}</span>
                            </button>

                            <button
                              onClick={() => handleInvitationDecision(invData.invitationId, invData.teamId, 'REJECT')}
                              disabled={actionLoadingId === invData.invitationId}
                              className="btn btn-secondary"
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                fontSize: '0.8rem',
                                borderRadius: '8px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px',
                              }}
                            >
                              <X size={14} />
                              <span>{actionLoadingId === invData.invitationId ? 'Declining...' : 'Decline'}</span>
                            </button>
                          </div>
                        ) : (
                          <div style={{ marginTop: '8px', fontSize: '0.775rem' }}>
                            {invData.status === 'ACCEPTED' ? (
                              <span style={{ color: '#0f766e', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Check size={13} />
                                Successfully joined project group! 🎉
                              </span>
                            ) : (
                              <span style={{ color: '#b91c1c', fontWeight: '600' }}>
                                Invitation declined
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Rich Join Request Card View */}
                    {isJoinRequest && (
                      <div style={{ marginTop: '6px' }}>
                        {/* Requester Avatar & Identity */}
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '10px',
                          borderRadius: '8px',
                          backgroundColor: '#f8f6f1',
                          marginBottom: '10px',
                        }}>
                          <UserAvatar
                            src={reqData.requesterAvatar}
                            name={reqData.requesterName}
                            size={38}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{
                              fontWeight: '700',
                              fontSize: '0.875rem',
                              color: '#1c1917',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}>
                              {reqData.requesterName}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#78716c' }}>
                              {reqData.department || 'Student'} • Year {reqData.academicYear || 3}
                            </div>
                          </div>
                          <span className="badge badge-primary" style={{ fontSize: '0.675rem' }}>
                            {reqData.teamName}
                          </span>
                        </div>

                        {/* Requester Skills Chips */}
                        {reqData.skills && reqData.skills.length > 0 ? (
                          <div style={{ marginBottom: '8px' }}>
                            <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#78716c', textTransform: 'uppercase', marginBottom: '4px' }}>
                              Proficiencies:
                            </div>
                            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                              {reqData.skills.slice(0, 4).map((sk, i) => (
                                <span
                                  key={i}
                                  className="badge badge-gray"
                                  style={{ fontSize: '0.675rem', padding: '2px 6px' }}
                                >
                                  {sk.name || sk.skill?.name || 'Skill'} (Lvl {sk.proficiencyLevel || 3})
                                </span>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div style={{ fontSize: '0.725rem', color: '#a8a29e', marginBottom: '8px' }}>
                            Profile skills: General Full-Stack
                          </div>
                        )}

                        {/* Requester Interests */}
                        {reqData.interests && reqData.interests.length > 0 && (
                          <div style={{ marginBottom: '8px' }}>
                            <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#78716c', textTransform: 'uppercase', marginBottom: '4px' }}>
                              Interests:
                            </div>
                            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                              {(Array.isArray(reqData.interests) ? reqData.interests : JSON.parse(reqData.interests || '[]')).slice(0, 3).map((it, i) => (
                                <span
                                  key={i}
                                  style={{
                                    fontSize: '0.675rem',
                                    padding: '2px 6px',
                                    borderRadius: '4px',
                                    backgroundColor: '#f2eee6',
                                    color: '#57534e',
                                  }}
                                >
                                  {it}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Requester Bio / Note */}
                        {(reqData.message || reqData.bio) && (
                          <div style={{
                            fontSize: '0.775rem',
                            color: '#57534e',
                            fontStyle: 'italic',
                            backgroundColor: 'rgba(255, 255, 255, 0.7)',
                            padding: '6px 10px',
                            borderRadius: '6px',
                            borderLeft: '2px solid #c25e38',
                            marginBottom: '10px',
                          }}>
                            "{reqData.message || reqData.bio}"
                          </div>
                        )}

                        {/* Request Action Buttons if PENDING */}
                        {isPending ? (
                          <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                            <button
                              onClick={() => handleDecision(reqData.requestId, reqData.teamId, 'ACCEPT')}
                              disabled={actionLoadingId === reqData.requestId}
                              className="btn btn-primary"
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                fontSize: '0.8rem',
                                borderRadius: '8px',
                              }}
                            >
                              <Check size={14} />
                              <span>{actionLoadingId === reqData.requestId ? 'Accepting...' : 'Accept Member'}</span>
                            </button>

                            <button
                              onClick={() => handleDecision(reqData.requestId, reqData.teamId, 'REJECT')}
                              disabled={actionLoadingId === reqData.requestId}
                              className="btn btn-secondary"
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                fontSize: '0.8rem',
                                borderRadius: '8px',
                              }}
                            >
                              <X size={14} />
                              <span>{actionLoadingId === reqData.requestId ? 'Rejecting...' : 'Decline'}</span>
                            </button>
                          </div>
                        ) : (
                          <div style={{ marginTop: '8px', fontSize: '0.775rem' }}>
                            {reqData.status === 'APPROVED' ? (
                              <span style={{ color: '#0f766e', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Check size={13} />
                                Approved & Enrolled into team
                              </span>
                            ) : (
                              <span style={{ color: '#b91c1c', fontWeight: '600' }}>
                                Request was declined
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Bottom Actions for General Notifications */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginTop: '8px',
                      paddingTop: '6px',
                      borderTop: '1px solid #f2eee6',
                    }}>
                      {notif.link ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <a
                            href={notif.link}
                            onClick={() => {
                              if (!notif.read) handleMarkAsRead(notif.id);
                              setIsOpen(false);
                            }}
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              color: '#c25e38',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                            }}
                          >
                            <span>{notif.type === 'TASK_ASSIGNED' ? 'Open Task Board' : 'View Workspace'}</span>
                            <ChevronRight size={13} />
                          </a>
                          {notif.type === 'TASK_ASSIGNED' && (
                            <a
                              href="/dashboard"
                              onClick={() => {
                                if (!notif.read) handleMarkAsRead(notif.id);
                                setIsOpen(false);
                              }}
                              style={{
                                fontSize: '0.75rem',
                                fontWeight: '600',
                                color: '#0f766e',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                              }}
                            >
                              <span>Dashboard</span>
                              <ChevronRight size={13} />
                            </a>
                          )}
                        </div>
                      ) : (
                        <div />
                      )}

                      {!notif.read && (
                        <button
                          onClick={() => handleMarkAsRead(notif.id)}
                          style={{
                            fontSize: '0.725rem',
                            color: '#78716c',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                          }}
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

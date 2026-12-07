'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import {
  Users,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
  ArrowRight,
  UserPlus,
  Check,
  Clock,
} from 'lucide-react';
import WhatIfSimulator from '@/components/matching/WhatIfSimulator';
import UserAvatar from '@/components/common/UserAvatar';

export default function ProjectMatchesPage({ params }) {
  const unwrappedParams = use(params);
  const projectId = unwrappedParams.id;

  const [project, setProject] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [topContributors, setTopContributors] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('contributors');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [invitedMembers, setInvitedMembers] = useState({});
  const [addingId, setAddingId] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const [projRes, matchRes] = await Promise.all([
          fetch(`/api/projects/${projectId}`, { cache: 'no-store' }).then(r => r.json()),
          fetch(`/api/projects/${projectId}/matches`, { cache: 'no-store' }).then(r => r.json()),
        ]);

        if (projRes.project) setProject(projRes.project);
        if (matchRes.recommendations) setRecommendations(matchRes.recommendations);
        if (matchRes.topContributors) setTopContributors(matchRes.topContributors);

        const allCandidates = matchRes.recommendations?.flatMap(r => r.members) || [];
        const candidateMap = new Map();
        allCandidates.forEach(c => candidateMap.set(c.id, c));
        setCandidates(Array.from(candidateMap.values()));
      } catch (err) {
        console.error('Error loading matches:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [projectId]);

  const handleInviteCandidate = async (candidate) => {
    const teamId = project.teams?.[0]?.id;
    if (!teamId) {
      alert('No active team workspace found for this project yet.');
      return;
    }

    try {
      setAddingId(candidate.id);
      const role = candidate.matchedSkills?.[0]?.role || 'ENGINEER';
      const res = await fetch(`/api/teams/${teamId}/invitations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: candidate.id, role }),
      });

      if (res.status === 401) {
        alert('Please sign in to invite contributors to your project team.');
        window.location.href = `/login?redirect=/projects/${projectId}/matches`;
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        if (data.error?.toLowerCase().includes('already') || data.error?.toLowerCase().includes('pending')) {
          setInvitedMembers(prev => ({ ...prev, [candidate.id]: true }));
          alert(data.error);
        } else {
          alert(data.error || 'Failed to send invitation');
        }
        return;
      }

      setInvitedMembers(prev => ({ ...prev, [candidate.id]: true }));
      setSuccessMessage(`Invitation sent to ${candidate.name}. They can accept or decline from Notifications.`);
      setTimeout(() => setSuccessMessage(''), 6000);
    } catch (err) {
      console.error(err);
      alert(err.message || 'Error sending invitation');
    } finally {
      setAddingId(null);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '56px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        Calculating skill coverage, availability overlap, and match scores...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="container" style={{ padding: '56px 0', textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: '600' }}>Project Not Found</h2>
        <Link href="/projects" className="btn btn-primary" style={{ marginTop: '14px' }}>Return to Projects</Link>
      </div>
    );
  }

  const filteredContributors = topContributors.filter(c => {
    if (filterCategory === 'ALL') return true;
    if (filterCategory === 'FRONTEND') {
      const skills = (c.userSkills || []).map(us => (us.skill?.name || '').toLowerCase());
      return skills.some(s => s.includes('react') || s.includes('next') || s.includes('tailwind') || s.includes('figma'));
    }
    if (filterCategory === 'BACKEND') {
      const skills = (c.userSkills || []).map(us => (us.skill?.name || '').toLowerCase());
      return skills.some(s => s.includes('node') || s.includes('postgres') || s.includes('graphql') || s.includes('docker'));
    }
    if (filterCategory === 'HIGH_AVAIL') {
      return (c.weeklyHours || 0) >= 16;
    }
    return true;
  });

  const activeTeam = project.teams?.[0];

  return (
    <div style={{ padding: '28px 0 64px 0' }}>
      <div className="container">
        {/* Header */}
        <div style={{ marginBottom: '20px', paddingBottom: '18px', borderBottom: '1px solid var(--border-light)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
            <Link href="/projects">Projects</Link>
            <span>/</span>
            <Link href={`/projects/${projectId}`}>{project.title}</Link>
            <span>/</span>
            <span style={{ color: 'var(--text-primary)', fontWeight: '500' }}>Team Matching</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
            <div>
              <h1 style={{ fontSize: '1.55rem', fontWeight: '700', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
                Team Matching &amp; Candidate Fit
              </h1>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '3px' }}>
                Ranked candidates and balanced team combinations for <strong style={{ color: 'var(--text-primary)' }}>{project.title}</strong>.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button
                onClick={() => setActiveTab('contributors')}
                className={`btn ${activeTab === 'contributors' ? 'btn-primary' : 'btn-secondary'}`}
              >
                <Users size={15} />
                <span>Candidates ({topContributors.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('recommendations')}
                className={`btn ${activeTab === 'recommendations' ? 'btn-primary' : 'btn-secondary'}`}
              >
                <span>Suggested Teams ({recommendations.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('simulator')}
                className={`btn ${activeTab === 'simulator' ? 'btn-primary' : 'btn-secondary'}`}
              >
                <SlidersHorizontal size={15} />
                <span>Weight Simulator</span>
              </button>
            </div>
          </div>
        </div>

        {successMessage && (
          <div style={{
            backgroundColor: 'var(--success-bg)',
            border: '1px solid var(--success-border)',
            color: 'var(--success)',
            padding: '10px 14px',
            borderRadius: '6px',
            marginBottom: '18px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontWeight: '500',
            fontSize: '0.85rem',
          }}>
            <CheckCircle2 size={15} />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Project Target Skills Bar */}
        <div className="card" style={{
          padding: '14px 18px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}>
          <div>
            <div style={{ fontSize: '0.7rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Target Project Skills
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {(project.requirements || []).map((r, i) => (
                <span key={i} className="badge badge-gray">
                  {r.skill?.name || r.skillName} (L{r.minProficiency}+) · {r.roleName || 'Contributor'}
                </span>
              ))}
            </div>
          </div>

          {activeTeam && (
            <Link href={`/teams/${activeTeam.id}`} className="btn btn-secondary" style={{ fontSize: '0.8rem' }}>
              <Users size={14} />
              <span>Open Team Workspace</span>
            </Link>
          )}
        </div>

        {/* TAB 1: INDIVIDUAL CANDIDATES */}
        {activeTab === 'contributors' && (
          <div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '16px',
            }}>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[
                  { key: 'ALL', label: `All (${topContributors.length})` },
                  { key: 'FRONTEND', label: 'Frontend' },
                  { key: 'BACKEND', label: 'Backend & DB' },
                  { key: 'HIGH_AVAIL', label: '16+ hrs/wk' },
                ].map(tab => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilterCategory(tab.key)}
                    className={`btn ${filterCategory === tab.key ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Showing <strong>{filteredContributors.length}</strong> candidates
              </div>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: '16px',
            }}>
              {filteredContributors.map((candidate, idx) => {
                const isAlreadyMember = activeTeam?.members?.some(m => m.userId === candidate.id || m.user?.id === candidate.id);
                const isInvited = invitedMembers[candidate.id];
                const isLead = candidate.id === project.ownerId;

                const matchedList = candidate.matchedSkills || [];
                const userOwnedList = (
                  candidate.ownedSkills ||
                  (candidate.userSkills || []).map(us => ({
                    name: us.skill?.name || us.skillName,
                    level: us.proficiencyLevel || 1,
                  }))
                ).filter(s => s.name);
                const greenSkills = matchedList.length > 0 ? matchedList : userOwnedList;
                const showingDirectMatches = matchedList.length > 0;

                return (
                  <div
                    key={candidate.id}
                    className="card"
                    style={{
                      padding: '18px 20px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      {/* Top Rank & Score */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{
                            backgroundColor: idx < 3 ? 'var(--primary)' : 'var(--bg-subtle)',
                            color: idx < 3 ? '#ffffff' : 'var(--text-secondary)',
                            fontSize: '0.72rem',
                            fontWeight: '600',
                            padding: '2px 7px',
                            borderRadius: '4px',
                          }} className="tabular-nums">
                            #{idx + 1}
                          </span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {candidate.department} · Year {candidate.academicYear}
                          </span>
                        </div>

                        <span className="badge badge-primary tabular-nums" style={{ fontWeight: '600' }}>
                          {candidate.matchFitScore}% fit
                        </span>
                      </div>

                      {/* Candidate Identity */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                        <UserAvatar user={candidate} size={38} />
                        <div>
                          <div style={{ fontSize: '0.96rem', fontWeight: '600', color: 'var(--text-primary)' }}>
                            {candidate.name}
                          </div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                            {candidate.email}
                          </div>
                        </div>
                      </div>

                      {/* Availability */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        backgroundColor: 'var(--bg-page)',
                        padding: '7px 10px',
                        borderRadius: '6px',
                        border: '1px solid var(--border-light)',
                        fontSize: '0.76rem',
                        color: 'var(--text-secondary)',
                        marginBottom: '12px',
                      }}>
                        <Clock size={13} color="var(--primary)" />
                        <span className="tabular-nums"><strong>{candidate.weeklyHours} hrs/wk</strong> available</span>
                        <span>·</span>
                        <span>Schedule overlap checked</span>
                      </div>

                      {/* Matched / Owned Skills (Green Only) */}
                      <div style={{ marginBottom: '12px' }}>
                        <div style={{ fontSize: '0.7rem', fontWeight: '600', textTransform: 'uppercase', color: '#15803d', marginBottom: '6px', letterSpacing: '0.03em' }}>
                          {showingDirectMatches ? 'Matched Project Skills' : 'Verified Profile Skills'}
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                          {greenSkills.map((sk, i) => (
                            <span
                              key={i}
                              style={{
                                backgroundColor: '#dcfce7',
                                border: '1px solid #86efac',
                                color: '#15803d',
                                padding: '3px 8px',
                                borderRadius: '4px',
                                fontSize: '0.74rem',
                                fontWeight: '600',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              <CheckCircle2 size={11} color="#16a34a" />
                              <span>
                                {sk.name}: L{sk.level}/5
                                {showingDirectMatches && sk.matchType === 'SEMANTIC' && sk.relatedTo
                                  ? ` (≈ ${sk.relatedTo})`
                                  : showingDirectMatches && sk.requiredLevel
                                    ? ` (Req ${sk.requiredLevel})`
                                    : ''}
                              </span>
                            </span>
                          ))}
                          {greenSkills.length === 0 && (
                            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                              No skills listed on profile yet.
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Additional Profile Skills */}
                      {showingDirectMatches && candidate.complementarySkills?.length > 0 && (
                        <div style={{ marginBottom: '12px' }}>
                          <div style={{ fontSize: '0.7rem', fontWeight: '600', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '5px' }}>
                            Other Profile Skills
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                            {candidate.complementarySkills.map((cs, i) => (
                              <span key={i} className="badge badge-gray" style={{ fontSize: '0.7rem' }}>
                                {cs.name} (L{cs.level})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Match Rationale */}
                      <div style={{
                        backgroundColor: 'var(--bg-page)',
                        padding: '9px 11px',
                        borderRadius: '6px',
                        border: '1px solid var(--border-light)',
                        fontSize: '0.76rem',
                        color: 'var(--text-secondary)',
                        marginBottom: '14px',
                        lineHeight: 1.5,
                      }}>
                        <div style={{ fontWeight: '600', color: 'var(--text-primary)', marginBottom: '3px' }}>
                          Match Rationale
                        </div>
                        <div>{candidate.strengths?.join(' · ')}</div>
                        {candidate.scoreBreakdown && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px', paddingTop: '6px', borderTop: '1px solid var(--border-light)', fontSize: '0.7rem', color: 'var(--text-muted)' }} className="tabular-nums">
                            <span>Skills <strong>{candidate.scoreBreakdown.skillScore}%</strong></span>
                            <span>Avail <strong>{candidate.scoreBreakdown.availabilityScore}%</strong></span>
                            <span>Role <strong>{candidate.scoreBreakdown.roleScore}%</strong></span>
                            <span>Interest <strong>{candidate.scoreBreakdown.interestScore}%</strong></span>
                            <span>Load <strong>{candidate.scoreBreakdown.workloadScore}%</strong></span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action */}
                    <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '12px' }}>
                      {isLead ? (
                        <div style={{
                          padding: '7px',
                          textAlign: 'center',
                          borderRadius: '6px',
                          backgroundColor: 'var(--bg-subtle)',
                          fontSize: '0.8rem',
                          color: 'var(--text-secondary)',
                          fontWeight: '500',
                        }}>
                          Project Owner / Lead
                        </div>
                      ) : isAlreadyMember ? (
                        <div style={{
                          padding: '7px',
                          textAlign: 'center',
                          borderRadius: '6px',
                          backgroundColor: 'var(--success-bg)',
                          border: '1px solid var(--success-border)',
                          color: 'var(--success)',
                          fontWeight: '600',
                          fontSize: '0.8rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '5px',
                        }}>
                          <Check size={14} />
                          <span>Team Member</span>
                        </div>
                      ) : isInvited ? (
                        <div style={{
                          padding: '7px',
                          textAlign: 'center',
                          borderRadius: '6px',
                          backgroundColor: 'var(--primary-light)',
                          border: '1px solid var(--primary-border)',
                          color: 'var(--primary)',
                          fontWeight: '600',
                          fontSize: '0.8rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '5px',
                        }}>
                          <Check size={14} />
                          <span>Invitation Sent</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleInviteCandidate(candidate)}
                          disabled={addingId === candidate.id}
                          className="btn btn-primary"
                          style={{ width: '100%' }}
                        >
                          <UserPlus size={14} />
                          <span>{addingId === candidate.id ? 'Sending...' : 'Invite to Project'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: SUGGESTED TEAMS */}
        {activeTab === 'recommendations' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
            {recommendations.map((team, idx) => (
              <div key={team.id || idx} className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: '600' }}>{team.name}</h3>
                      {team.tag && <span className="badge badge-primary">{team.tag}</span>}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {team.members?.length || 0} members
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div className="tabular-nums" style={{ fontSize: '1.4rem', fontWeight: '700', color: team.overallScore >= 80 ? 'var(--success)' : 'var(--primary)' }}>
                      {team.overallScore}%
                    </div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: '600' }}>FIT SCORE</div>
                  </div>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(5, 1fr)',
                  gap: '6px',
                  padding: '8px',
                  backgroundColor: 'var(--bg-page)',
                  border: '1px solid var(--border-light)',
                  borderRadius: '6px',
                  textAlign: 'center',
                  marginBottom: '14px',
                }} className="tabular-nums">
                  {[
                    { label: 'Skills', val: team.components?.skillScore },
                    { label: 'Avail', val: team.components?.availabilityScore },
                    { label: 'Interest', val: team.components?.interestScore },
                    { label: 'Role', val: team.components?.roleScore },
                    { label: 'Load', val: team.components?.workloadScore },
                  ].map(sc => (
                    <div key={sc.label}>
                      <div style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>{sc.label}</div>
                      <div style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-primary)' }}>{sc.val}%</div>
                    </div>
                  ))}
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '8px' }}>PROPOSED MEMBERS</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                    {team.members?.map(m => (
                      <div key={m.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <UserAvatar user={m} size={24} />
                          <span style={{ fontWeight: '500' }}>{m.name}</span>
                        </div>
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {m.studentProfile?.department || 'Engineering'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-light)', paddingTop: '12px', fontSize: '0.78rem' }}>
                  {team.explanations?.reasons?.slice(0, 2).map((r, i) => (
                    <div key={i} style={{ display: 'flex', gap: '6px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      <CheckCircle2 size={13} color="var(--success)" style={{ flexShrink: 0, marginTop: '2px' }} />
                      <span>{r}</span>
                    </div>
                  ))}
                  {team.explanations?.improvements?.slice(0, 1).map((imp, i) => (
                    <div key={i} style={{ display: 'flex', gap: '6px', color: 'var(--danger)', marginTop: '4px' }}>
                      <AlertTriangle size={13} style={{ flexShrink: 0, marginTop: '2px' }} />
                      <span>{imp}</span>
                    </div>
                  ))}
                </div>

                <div style={{ marginTop: '14px' }}>
                  <Link
                    href={activeTeam ? `/teams/${activeTeam.id}` : `/projects/${projectId}`}
                    className="btn btn-secondary"
                    style={{ width: '100%' }}
                  >
                    <span>Open Workspace</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: WHAT-IF WEIGHT SIMULATOR */}
        {activeTab === 'simulator' && (
          <WhatIfSimulator project={project} initialCandidates={candidates} />
        )}
      </div>
    </div>
  );
}

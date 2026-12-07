'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Plus,
  Minus,
  Check,
  Calendar,
  Users,
} from 'lucide-react';

export default function LandingPage() {
  const [activeTab, setActiveTab] = useState('matching');
  const [domain, setDomain] = useState('web');
  const [openFaq, setOpenFaq] = useState(0);

  const domainSamples = {
    web: {
      project: 'TeamSync — Collaboration Platform',
      deadline: 'Nov 8, 2026',
      status: 'In Progress',
      members: [
        { initials: 'AC', name: 'Alex Chen', role: 'Project Lead', skills: ['Next.js', 'PostgreSQL', 'Node.js'], match: '92%', hours: '18h/wk' },
        { initials: 'PS', name: 'Priya Sharma', role: 'DevOps', skills: ['Docker', 'CI/CD'], match: '88%', hours: '15h/wk' },
        { initials: 'MV', name: 'Marcus Vance', role: 'UI/UX', skills: ['Figma', 'React'], match: '85%', hours: '16h/wk' },
        { initials: 'DK', name: 'David Kim', role: 'Backend', skills: ['Node.js', 'PostgreSQL'], match: '87%', hours: '16h/wk' },
      ],
    },
    ai: {
      project: 'HealthPulse — Telemetry Monitor',
      deadline: 'Nov 15, 2026',
      status: 'Recruiting',
      members: [
        { initials: 'SM', name: 'Sarah Miller', role: 'ML Lead', skills: ['Python', 'PyTorch', 'FastAPI'], match: '94%', hours: '18h/wk' },
        { initials: 'LO', name: 'Liam O’Connor', role: 'Data', skills: ['Python', 'SQL', 'Pandas'], match: '89%', hours: '16h/wk' },
        { initials: 'ER', name: 'Elena Rostova', role: 'Security', skills: ['FastAPI', 'Docker'], match: '86%', hours: '15h/wk' },
        { initials: 'JL', name: 'Jason Lee', role: 'Frontend', skills: ['React', 'TypeScript'], match: '84%', hours: '16h/wk' },
      ],
    },
    iot: {
      project: 'EcoTrack — Campus Carbon Monitor',
      deadline: 'Dec 1, 2026',
      status: 'Recruiting',
      members: [
        { initials: 'MP', name: 'Maya Patel', role: 'Firmware', skills: ['C/C++', 'ESP32'], match: '93%', hours: '17h/wk' },
        { initials: 'RM', name: 'Rohan Mehta', role: 'Telemetry', skills: ['Python', 'MQTT'], match: '88%', hours: '15h/wk' },
        { initials: 'CD', name: 'Chloe Dubois', role: 'Modeling', skills: ['Python', 'Scikit-Learn'], match: '85%', hours: '16h/wk' },
        { initials: 'SG', name: 'Sofia Garcia', role: 'Dashboard', skills: ['React', 'Charts'], match: '83%', hours: '14h/wk' },
      ],
    },
  };

  const currentSample = domainSamples[domain];

  const faqs = [
    {
      q: 'How does TeamSync match students to projects?',
      a: 'Candidates are scored across five practical factors: skill coverage and proficiency (42%), weekly schedule overlap (22%), preferred role alignment (14%), domain interest (12%), and current workload capacity (10%). You can adjust these weights anytime in the Match Simulator.',
    },
    {
      q: 'How are contributions tracked across a semester?',
      a: 'Every time a teammate moves a task to In Progress, In Review, or Completed, they write a brief note describing what they worked on. That note becomes a timestamped entry in the team’s contribution history and the Team Owner overview.',
    },
    {
      q: 'Can someone approve their own deliverable?',
      a: 'No. Deliverable reviews enforce an author check so the person who submitted work cannot approve it themselves—another teammate must review and sign off.',
    },
    {
      q: 'What does the Team Owner page show?',
      a: 'It shows how many projects are currently ongoing and lets you click any project to inspect its title, active members, submission deadline, task progress, and full contribution log.',
    },
  ];

  return (
    <div style={{ backgroundColor: '#faf9f6', color: '#18181b' }}>
      {/* 1. CALM EDITORIAL HERO */}
      <section style={{
        backgroundColor: '#f6f3ec',
        borderBottom: '1px solid #e6e1d6',
        padding: '64px 0 68px 0',
      }}>
        <div className="container">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))',
            gap: '48px',
            alignItems: 'center',
          }}>
            {/* Left Copy */}
            <div>
              <p style={{
                fontSize: '0.78rem',
                fontWeight: '600',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: '#b85028',
                marginBottom: '14px',
              }}>
                AI-Powered Academic Team Formation
              </p>

              <h1 style={{
                fontSize: 'clamp(2.2rem, 3.8vw, 3.05rem)',
                fontWeight: '600',
                letterSpacing: '-0.032em',
                lineHeight: 1.12,
                color: '#18181b',
                marginBottom: '18px',
              }}>
                Build balanced student teams,{' '}
                <span style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', fontWeight: '400', color: '#b85028' }}>
                  together.
                </span>
              </h1>

              <p style={{
                fontSize: '1.02rem',
                color: '#52525b',
                lineHeight: 1.65,
                marginBottom: '28px',
                maxWidth: '500px',
              }}>
                Pair classmates by verified skills and shared weekly hours, organize sprint tasks on a shared board, and keep an honest record of everyone&apos;s work.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                <Link href="/projects" className="btn btn-primary" style={{ padding: '10px 20px', fontSize: '0.88rem' }}>
                  <span>Browse Projects</span>
                  <ArrowRight size={15} />
                </Link>
                <Link href="/projects/proj-teamsync/matches" className="btn btn-secondary" style={{ padding: '10px 20px', fontSize: '0.88rem' }}>
                  <span>Match Simulator</span>
                </Link>
              </div>
            </div>

            {/* Right Quiet Product Snapshot */}
            <div style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2ddd3',
              borderRadius: '10px',
              boxShadow: '0 10px 30px -12px rgba(24, 24, 27, 0.08)',
              overflow: 'hidden',
            }}>
              <div style={{
                padding: '14px 20px',
                borderBottom: '1px solid #efede7',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}>
                <div>
                  <div style={{ fontSize: '0.88rem', fontWeight: '600', color: '#18181b' }}>
                    TeamSync — Core Cohort
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#71717a', marginTop: '1px' }}>
                    Tue &amp; Thu · 4:00–6:00 PM overlap
                  </div>
                </div>
                <span style={{
                  fontSize: '0.72rem',
                  fontWeight: '600',
                  color: '#15803d',
                  backgroundColor: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  padding: '3px 8px',
                  borderRadius: '4px',
                }}>
                  4 / 4 Matched
                </span>
              </div>

              <div style={{ padding: '8px 20px' }}>
                {domainSamples.web.members.map((m, i) => (
                  <div
                    key={m.name}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 0',
                      borderBottom: i < 3 ? '1px solid #f2efe9' : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                      <div style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        backgroundColor: '#fdf3ee',
                        border: '1px solid #f2cfc0',
                        color: '#b85028',
                        fontSize: '0.72rem',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        {m.initials}
                      </div>
                      <div>
                        <div style={{ fontSize: '0.86rem', fontWeight: '600', color: '#18181b' }}>{m.name}</div>
                        <div style={{ fontSize: '0.75rem', color: '#71717a' }}>{m.role} · {m.hours}</div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '0.74rem', color: '#52525b' }}>{m.skills[0]}</span>
                      <span style={{
                        fontSize: '0.74rem',
                        fontWeight: '600',
                        color: '#15803d',
                        backgroundColor: '#f0fdf4',
                        padding: '2px 7px',
                        borderRadius: '4px',
                      }} className="tabular-nums">
                        {m.match}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{
                padding: '11px 20px',
                backgroundColor: '#faf9f6',
                borderTop: '1px solid #efede7',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.76rem',
                color: '#71717a',
              }}>
                <span>Latest: Marcus Vance updated Kanban UI</span>
                <span style={{ color: '#b85028', fontWeight: '500' }}>+1.0 pts</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. QUIET 3-COLUMN PRINCIPLES */}
      <section style={{ borderBottom: '1px solid #e6e1d6', backgroundColor: '#ffffff', padding: '44px 0' }}>
        <div className="container">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '32px',
          }}>
            {[
              {
                title: 'Match by real availability',
                desc: 'Skills only matter if teammates can meet. TeamSync checks weekly hour overlap before ranking candidates.',
              },
              {
                title: 'Keep work visible',
                desc: 'Every status change on the Kanban board asks what was done, creating a clean timeline without extra meetings.',
              },
              {
                title: 'Fair peer sign-off',
                desc: 'Teammates review each other’s deliverables, and team owners can inspect every project’s progress and deadlines.',
              },
            ].map((item) => (
              <div key={item.title}>
                <h2 style={{ fontSize: '1rem', fontWeight: '600', color: '#18181b', marginBottom: '6px' }}>
                  {item.title}
                </h2>
                <p style={{ fontSize: '0.88rem', color: '#52525b', lineHeight: 1.6 }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. CLEAN WORKSPACE PREVIEW */}
      <section style={{ padding: '64px 0' }}>
        <div className="container">
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '16px',
            marginBottom: '24px',
          }}>
            <div>
              <h2 style={{ fontSize: '1.65rem', fontWeight: '600', letterSpacing: '-0.025em', color: '#18181b' }}>
                One workspace from kickoff to submission
              </h2>
              <p style={{ fontSize: '0.92rem', color: '#52525b', marginTop: '4px' }}>
                Explore how matching, task updates, and project history fit together.
              </p>
            </div>

            {/* Clean Underline Tabs */}
            <div style={{ display: 'flex', gap: '20px', borderBottom: '1px solid #e4e4e7' }}>
              {[
                { id: 'matching', label: 'Candidate Matching' },
                { id: 'workspace', label: 'Task Board' },
                { id: 'oversight', label: 'Owner History' },
              ].map(tab => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    style={{
                      padding: '8px 2px',
                      fontSize: '0.86rem',
                      fontWeight: active ? '600' : '500',
                      color: active ? '#18181b' : '#71717a',
                      borderBottom: active ? '2px solid #b85028' : '2px solid transparent',
                      marginBottom: '-1px',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2ddd3',
            borderRadius: '10px',
            overflow: 'hidden',
          }}>
            {/* Sub-header */}
            <div style={{
              padding: '16px 22px',
              borderBottom: '1px solid #efede7',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              backgroundColor: '#faf9f6',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: '600', fontSize: '0.95rem', color: '#18181b' }}>{currentSample.project}</span>
                <span style={{ fontSize: '0.78rem', color: '#71717a', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Users size={13} /> 4 members
                </span>
                <span style={{ fontSize: '0.78rem', color: '#71717a', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Calendar size={13} /> Due {currentSample.deadline}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '6px' }}>
                {[
                  { key: 'web', label: 'Web App' },
                  { key: 'ai', label: 'AI / ML' },
                  { key: 'iot', label: 'IoT' },
                ].map(d => (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => setDomain(d.key)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '4px',
                      fontSize: '0.76rem',
                      fontWeight: '500',
                      backgroundColor: domain === d.key ? '#18181b' : '#ffffff',
                      color: domain === d.key ? '#ffffff' : '#52525b',
                      border: '1px solid #d4d4d8',
                    }}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tab Views */}
            <div style={{ padding: '22px' }}>
              {activeTab === 'matching' && (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                    <thead>
                      <tr style={{ textAlign: 'left', color: '#71717a', borderBottom: '1px solid #efede7' }}>
                        <th style={{ padding: '8px 10px', fontWeight: '500' }}>Student</th>
                        <th style={{ padding: '8px 10px', fontWeight: '500' }}>Role</th>
                        <th style={{ padding: '8px 10px', fontWeight: '500' }}>Matched Skills</th>
                        <th style={{ padding: '8px 10px', fontWeight: '500' }}>Availability</th>
                        <th style={{ padding: '8px 10px', fontWeight: '500', textAlign: 'right' }}>Fit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentSample.members.map((m, idx) => (
                        <tr key={m.name} style={{ borderBottom: idx < currentSample.members.length - 1 ? '1px solid #f4f2ed' : 'none' }}>
                          <td style={{ padding: '12px 10px', fontWeight: '600' }}>{m.name}</td>
                          <td style={{ padding: '12px 10px', color: '#52525b' }}>{m.role}</td>
                          <td style={{ padding: '12px 10px' }}>
                            <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                              {m.skills.map(sk => (
                                <span
                                  key={sk}
                                  style={{
                                    padding: '2px 8px',
                                    borderRadius: '4px',
                                    fontSize: '0.75rem',
                                    fontWeight: '500',
                                    backgroundColor: '#f0fdf4',
                                    color: '#15803d',
                                    border: '1px solid #bbf7d0',
                                  }}
                                >
                                  {sk}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td style={{ padding: '12px 10px', color: '#52525b' }} className="tabular-nums">{m.hours}</td>
                          <td style={{ padding: '12px 10px', fontWeight: '600', color: '#b85028', textAlign: 'right' }} className="tabular-nums">
                            {m.match}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {activeTab === 'workspace' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px' }}>
                  {[
                    { status: 'In Progress', badge: 'badge-primary', task: 'Implement API rate limiting & session check', assignee: currentSample.members[0].name, note: 'Added JWT verification middleware' },
                    { status: 'In Review', badge: 'badge-warning', task: 'Responsive dashboard & mobile navigation', assignee: currentSample.members[2].name, note: 'PR #18 ready for teammate review' },
                    { status: 'Completed', badge: 'badge-success', task: 'PostgreSQL schema & seed migrations', assignee: currentSample.members[3].name, note: 'Verified indexes & foreign keys' },
                  ].map(item => (
                    <div key={item.task} style={{ padding: '16px', border: '1px solid #e6e1d6', borderRadius: '8px', backgroundColor: '#faf9f6' }}>
                      <span className={`badge ${item.badge}`} style={{ marginBottom: '10px' }}>{item.status}</span>
                      <div style={{ fontSize: '0.9rem', fontWeight: '600', marginBottom: '6px' }}>{item.task}</div>
                      <div style={{ fontSize: '0.8rem', color: '#52525b', marginBottom: '10px' }}>{item.note}</div>
                      <div style={{ fontSize: '0.74rem', color: '#71717a' }}>Assigned to {item.assignee}</div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'oversight' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
                  {currentSample.members.map((m, idx) => (
                    <div key={m.name} style={{ padding: '16px', border: '1px solid #e6e1d6', borderRadius: '8px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <span style={{ fontWeight: '600', fontSize: '0.88rem' }}>{m.name}</span>
                        <span className="badge badge-gray tabular-nums">{(14.5 - idx * 2.1).toFixed(1)} pts</span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#52525b', marginBottom: '10px' }}>{m.role}</div>
                      <div style={{ height: '4px', backgroundColor: '#f4f4f5', borderRadius: '2px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${90 - idx * 15}%`, backgroundColor: '#b85028' }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4. TWO-COLUMN AUDIENCE SPLIT */}
      <section style={{ padding: '12px 0 64px 0' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
            <div style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2ddd3',
              borderRadius: '10px',
              padding: '28px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}>
              <div>
                <div style={{ fontSize: '0.74rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#b85028', marginBottom: '8px' }}>
                  For Students
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '600', marginBottom: '10px' }}>
                  Join projects that fit your skills and schedule
                </h3>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.86rem', color: '#52525b', marginBottom: '22px' }}>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Check size={14} color="#15803d" /> See matched project skills clearly highlighted</li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Check size={14} color="#15803d" /> Receive task notifications directly in your dashboard</li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Check size={14} color="#15803d" /> Log completed work with every status update</li>
                </ul>
              </div>
              <Link href="/projects" style={{ fontSize: '0.86rem', fontWeight: '600', color: '#b85028', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <span>Browse open projects</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            <div style={{
              backgroundColor: '#f6f3ec',
              border: '1px solid #e2ddd3',
              borderRadius: '10px',
              padding: '28px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}>
              <div>
                <div style={{ fontSize: '0.74rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#52525b', marginBottom: '8px' }}>
                  For Team Owners &amp; Faculty
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '600', marginBottom: '10px' }}>
                  Monitor ongoing projects without chasing updates
                </h3>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.86rem', color: '#52525b', marginBottom: '22px' }}>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Check size={14} color="#b85028" /> View how many projects are currently ongoing</li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Check size={14} color="#b85028" /> Click any project for member count, deadline &amp; logs</li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Check size={14} color="#b85028" /> Enforce peer review before deliverables are approved</li>
                </ul>
              </div>
              <Link href="/admin" style={{ fontSize: '0.86rem', fontWeight: '600', color: '#18181b', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <span>Open Team Owner Hub</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. UNDERSTATED EDITORIAL FAQ */}
      <section style={{ borderTop: '1px solid #e6e1d6', backgroundColor: '#ffffff', padding: '56px 0' }}>
        <div className="container" style={{ maxWidth: '780px' }}>
          <h2 style={{ fontSize: '1.4rem', fontWeight: '600', letterSpacing: '-0.02em', marginBottom: '20px' }}>
            Questions &amp; Answers
          </h2>

          <div>
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} style={{ borderBottom: '1px solid #efede7' }}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    style={{
                      width: '100%',
                      padding: '18px 0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '16px',
                      textAlign: 'left',
                      fontSize: '0.94rem',
                      fontWeight: '600',
                      color: '#18181b',
                    }}
                  >
                    <span>{faq.q}</span>
                    {isOpen ? <Minus size={16} color="#71717a" /> : <Plus size={16} color="#71717a" />}
                  </button>
                  {isOpen && (
                    <p style={{ paddingBottom: '18px', fontSize: '0.88rem', color: '#52525b', lineHeight: 1.65 }}>
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

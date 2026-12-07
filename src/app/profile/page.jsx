'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Save,
  CheckCircle2,
  Plus,
  Trash2,
} from 'lucide-react';
import AvatarUploader from '@/components/common/AvatarUploader';

export default function ProfilePage() {
  const [user, setUser] = useState(null);
  const [allSkills, setAllSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const [name, setName] = useState('');
  const [department, setDepartment] = useState('Computer Science');
  const [academicYear, setAcademicYear] = useState(3);
  const [weeklyAvailabilityHours, setWeeklyAvailabilityHours] = useState(18);
  const [workloadCapacity, setWorkloadCapacity] = useState(20);
  const [bio, setBio] = useState('');
  const [learningGoals, setLearningGoals] = useState('');
  const [currentCommitments, setCurrentCommitments] = useState('');
  const [interestsText, setInterestsText] = useState('Web Development, AI/ML, Cloud');
  const [preferredRolesText, setPreferredRolesText] = useState('Full-Stack Developer, Project Lead');

  const [skills, setSkills] = useState([]);
  const [availability, setAvailability] = useState([]);

  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  useEffect(() => {
    async function loadData() {
      try {
        const [meRes, skillsRes] = await Promise.all([
          fetch('/api/auth/me', { cache: 'no-store' }).then(r => r.json()),
          fetch('/api/skills', { cache: 'no-store' }).then(r => r.json()),
        ]);

        if (skillsRes.skills) setAllSkills(skillsRes.skills);

        if (meRes.authenticated && meRes.user) {
          const u = meRes.user;
          setUser(u);
          setName(u.name || '');

          const p = u.studentProfile || {};
          setDepartment(p.department || 'Computer Science');
          setAcademicYear(p.academicYear || 3);
          setWeeklyAvailabilityHours(p.weeklyAvailabilityHours || 18);
          setWorkloadCapacity(p.workloadCapacity || 20);
          setBio(p.bio || '');
          setLearningGoals(p.learningGoals || '');
          setCurrentCommitments(p.currentCommitments || '');

          if (p.interests) {
            try {
              const parsed = typeof p.interests === 'string' ? JSON.parse(p.interests) : p.interests;
              setInterestsText(Array.isArray(parsed) ? parsed.join(', ') : String(p.interests));
            } catch {
              setInterestsText(String(p.interests));
            }
          }

          if (p.preferredRoles) {
            try {
              const parsed = typeof p.preferredRoles === 'string' ? JSON.parse(p.preferredRoles) : p.preferredRoles;
              setPreferredRolesText(Array.isArray(parsed) ? parsed.join(', ') : String(p.preferredRoles));
            } catch {
              setPreferredRolesText(String(p.preferredRoles));
            }
          }

          if (u.userSkills) {
            setSkills(u.userSkills.map(us => ({
              skillId: us.skillId,
              level: us.proficiencyLevel || 3,
            })));
          }

          if (u.availabilitySlots) {
            setAvailability(u.availabilitySlots.map(a => ({
              dayOfWeek: a.dayOfWeek,
              startHour: a.startHour,
              endHour: a.endHour,
            })));
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleAddSkill = () => {
    const available = allSkills.find(s => !skills.some(sk => sk.skillId === s.id));
    if (available) {
      setSkills([...skills, { skillId: available.id, level: 3 }]);
    }
  };

  const handleRemoveSkill = (skillId) => {
    setSkills(skills.filter(s => s.skillId !== skillId));
  };

  const handleSkillLevelChange = (skillId, level) => {
    setSkills(skills.map(s => s.skillId === skillId ? { ...s, level: Number(level) } : s));
  };

  const handleAddSlot = () => {
    setAvailability([...availability, { dayOfWeek: 1, startHour: 14, endHour: 18 }]);
  };

  const handleRemoveSlot = (idx) => {
    setAvailability(availability.filter((_, i) => i !== idx));
  };

  const handleSlotChange = (idx, field, val) => {
    const updated = [...availability];
    updated[idx][field] = Number(val);
    setAvailability(updated);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMessage('');

    try {
      const interestsArray = interestsText.split(',').map(s => s.trim()).filter(Boolean);
      const rolesArray = preferredRolesText.split(',').map(s => s.trim()).filter(Boolean);

      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          department,
          academicYear: Number(academicYear),
          weeklyAvailabilityHours: Number(weeklyAvailabilityHours),
          workloadCapacity: Number(workloadCapacity),
          bio,
          learningGoals,
          currentCommitments,
          interests: JSON.stringify(interestsArray),
          preferredRoles: JSON.stringify(rolesArray),
          skills,
          availability,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setUser(data.user);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('teamsync-user-updated', { detail: data.user }));
          }
        }
        setSuccessMessage('Profile saved.');
        setTimeout(() => setSuccessMessage(''), 4000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '56px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        Loading profile...
      </div>
    );
  }

  return (
    <div style={{ padding: '28px 0 64px 0' }}>
      <div className="container" style={{ maxWidth: '860px' }}>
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
              Student Profile &amp; Availability
            </h1>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '3px' }}>
              Keep your skills, proficiency levels, interests, and weekly hours up to date for project matching.
            </p>
          </div>

          <button onClick={handleSave} disabled={saving} className="btn btn-primary">
            <Save size={15} />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>

        {!user && (
          <div className="card" style={{ padding: '16px 20px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              Sign in to edit and save your student profile.
            </span>
            <Link href="/login?redirect=/profile" className="btn btn-primary">Sign in</Link>
          </div>
        )}

        {successMessage && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 14px',
            backgroundColor: 'var(--success-bg)',
            color: 'var(--success)',
            border: '1px solid var(--success-border)',
            borderRadius: '6px',
            marginBottom: '18px',
            fontSize: '0.85rem',
            fontWeight: '500',
          }}>
            <CheckCircle2 size={15} />
            <span>{successMessage}</span>
          </div>
        )}

        {user && (
          <AvatarUploader
            user={user}
            onSaved={(updatedUser) => setUser(updatedUser)}
          />
        )}

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* General Info */}
          <div className="card" style={{ padding: '20px' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '14px' }}>Basic Information</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>Full Name</label>
                <input type="text" required value={name} onChange={e => setName(e.target.value)} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>Department</label>
                  <select value={department} onChange={e => setDepartment(e.target.value)}>
                    <option value="Computer Science">Computer Science</option>
                    <option value="Data Science">Data Science</option>
                    <option value="Information Technology">Information Technology</option>
                    <option value="Software Engineering">Software Engineering</option>
                    <option value="Electrical Engineering">Electrical Engineering</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>Academic Year</label>
                  <select value={academicYear} onChange={e => setAcademicYear(Number(e.target.value))}>
                    <option value="1">Year 1 (Freshman)</option>
                    <option value="2">Year 2 (Sophomore)</option>
                    <option value="3">Year 3 (Junior)</option>
                    <option value="4">Year 4 (Senior)</option>
                    <option value="5">Graduate</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>Short Bio</label>
                <textarea
                  rows="3"
                  placeholder="Summarize your technical background and project interests..."
                  value={bio}
                  onChange={e => setBio(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Skills */}
          <div className="card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h2 style={{ fontSize: '1rem', fontWeight: '600' }}>Skills &amp; Proficiency</h2>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Used for project skill matching (1 = Beginner, 5 = Expert)</p>
              </div>
              <button type="button" onClick={handleAddSkill} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '0.78rem' }}>
                <Plus size={13} />
                <span>Add Skill</span>
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
              {skills.map(sk => {
                const skillObj = allSkills.find(s => s.id === sk.skillId);
                return (
                  <div
                    key={sk.skillId}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      backgroundColor: 'var(--bg-page)',
                      borderRadius: '6px',
                      border: '1px solid var(--border-light)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: '600', fontSize: '0.85rem' }}>{skillObj?.name || sk.skillId}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{skillObj?.category}</div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <select
                        value={sk.level}
                        onChange={e => handleSkillLevelChange(sk.skillId, e.target.value)}
                        style={{ width: 'auto', padding: '4px 8px', fontSize: '0.78rem' }}
                      >
                        <option value="1">L1</option>
                        <option value="2">L2</option>
                        <option value="3">L3</option>
                        <option value="4">L4</option>
                        <option value="5">L5</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(sk.skillId)}
                        style={{ color: 'var(--danger)', padding: '4px' }}
                        title="Remove skill"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Weekly Availability */}
          <div className="card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h2 style={{ fontSize: '1rem', fontWeight: '600' }}>Weekly Availability</h2>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Used to calculate schedule overlap with teammates</p>
              </div>
              <button type="button" onClick={handleAddSlot} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '0.78rem' }}>
                <Plus size={13} />
                <span>Add Slot</span>
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {availability.map((slot, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '2fr 1.2fr 1.2fr 36px',
                    gap: '8px',
                    alignItems: 'center',
                    padding: '8px 10px',
                    backgroundColor: 'var(--bg-page)',
                    border: '1px solid var(--border-light)',
                    borderRadius: '6px',
                  }}
                >
                  <select value={slot.dayOfWeek} onChange={e => handleSlotChange(idx, 'dayOfWeek', e.target.value)}>
                    {DAYS.map((d, i) => (
                      <option key={i} value={i}>{d}</option>
                    ))}
                  </select>

                  <select value={slot.startHour} onChange={e => handleSlotChange(idx, 'startHour', e.target.value)}>
                    {Array.from({ length: 24 }).map((_, h) => (
                      <option key={h} value={h}>{h}:00</option>
                    ))}
                  </select>

                  <select value={slot.endHour} onChange={e => handleSlotChange(idx, 'endHour', e.target.value)}>
                    {Array.from({ length: 24 }).map((_, h) => (
                      <option key={h + 1} value={h + 1}>{h + 1}:00</option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(idx)}
                    style={{ color: 'var(--danger)', padding: '6px', display: 'flex', justifyContent: 'center' }}
                    title="Remove slot"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Interests & Capacity */}
          <div className="card" style={{ padding: '20px' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '14px' }}>Interests, Roles &amp; Capacity</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>
                  Domain Interests (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Web Development, AI/ML, FinTech"
                  value={interestsText}
                  onChange={e => setInterestsText(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>
                  Preferred Roles (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Project Lead, Frontend Lead, Backend Developer"
                  value={preferredRolesText}
                  onChange={e => setPreferredRolesText(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>Weekly Availability (hrs/wk)</label>
                  <input type="number" min="5" max="40" value={weeklyAvailabilityHours} onChange={e => setWeeklyAvailabilityHours(Number(e.target.value))} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>Max Workload Capacity (hrs/wk)</label>
                  <input type="number" min="5" max="50" value={workloadCapacity} onChange={e => setWorkloadCapacity(Number(e.target.value))} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>External Commitments</label>
                <input
                  type="text"
                  placeholder="e.g. 2 courses, part-time lab assistant"
                  value={currentCommitments}
                  onChange={e => setCurrentCommitments(e.target.value)}
                />
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

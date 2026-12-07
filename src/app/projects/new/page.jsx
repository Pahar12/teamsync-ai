'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Plus, Trash2, SlidersHorizontal } from 'lucide-react';

export default function NewProjectPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Web Development');
  const [expectedTeamSize, setExpectedTeamSize] = useState(4);
  const [weeklyMeetingHours, setWeeklyMeetingHours] = useState(4);
  const [workloadHours, setWorkloadHours] = useState(60);
  const [deadline, setDeadline] = useState('2026-11-08');

  const [availableSkills, setAvailableSkills] = useState([]);
  const [requirements, setRequirements] = useState([
    { skillId: 'sk-nextjs', minProficiency: 3, roleName: 'Frontend Lead', isRequired: true },
    { skillId: 'sk-postgres', minProficiency: 3, roleName: 'Backend & DB Lead', isRequired: true },
  ]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/skills')
      .then(res => res.json())
      .then(data => {
        if (data.skills) setAvailableSkills(data.skills);
      })
      .catch(console.error);
  }, []);

  const addRequirement = () => {
    const defaultSkill = availableSkills[0]?.id || 'sk-react';
    setRequirements([
      ...requirements,
      { skillId: defaultSkill, minProficiency: 3, roleName: 'Engineer', isRequired: true },
    ]);
  };

  const removeRequirement = (idx) => {
    setRequirements(requirements.filter((_, i) => i !== idx));
  };

  const updateRequirement = (idx, field, val) => {
    const updated = [...requirements];
    updated[idx][field] = val;
    setRequirements(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          category,
          expectedTeamSize: Number(expectedTeamSize),
          weeklyMeetingHours: Number(weeklyMeetingHours),
          workloadHours: Number(workloadHours),
          deadline: new Date(deadline).toISOString(),
          requirements,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to create project');
        setLoading(false);
        return;
      }

      window.open(`/projects/${data.project.id}/matches`, '_blank');
      router.push(`/projects/${data.project.id}`);
    } catch (err) {
      setError(err.message || 'Submission failed');
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '28px 0 64px 0' }}>
      <div className="container" style={{ maxWidth: '760px' }}>
        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
            <Link href="/projects">Projects</Link>
            <span>/</span>
            <span style={{ color: 'var(--text-primary)', fontWeight: '500' }}>New Project</span>
          </div>

          <h1 style={{ fontSize: '1.55rem', fontWeight: '700', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            Create a Project
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '3px' }}>
            Define scope, required skills, and team capacity to match eligible students.
          </p>
        </div>

        {/* Starter Templates */}
        <div className="card" style={{ padding: '14px 16px', marginBottom: '18px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)', marginBottom: '8px' }}>
            Starter Templates
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '0.78rem', padding: '6px 10px' }}
              onClick={() => {
                setTitle('CloudScale: Full-Stack React & Next.js Analytics Hub');
                setDescription('Web application built with Next.js 15, React 19, PostgreSQL, and Node.js featuring collaborative dashboards and API services.');
                setCategory('Web Development');
                setExpectedTeamSize(4);
                setWeeklyMeetingHours(4);
                setRequirements([
                  { skillId: 'sk-nextjs', minProficiency: 4, roleName: 'Frontend Lead', isRequired: true },
                  { skillId: 'sk-react', minProficiency: 4, roleName: 'UI Component Engineer', isRequired: true },
                  { skillId: 'sk-postgres', minProficiency: 3, roleName: 'Backend & Database Lead', isRequired: true },
                  { skillId: 'sk-nodejs', minProficiency: 3, roleName: 'API Lead', isRequired: true },
                ]);
              }}
            >
              Full-Stack Web App
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '0.78rem', padding: '6px 10px' }}
              onClick={() => {
                setTitle('NeuroVision: Autonomous Drone Vision Capstone');
                setDescription('Computer vision and edge localization pipeline built on PyTorch, Python, OpenCV, and ROS 2 for obstacle detection.');
                setCategory('AI/ML');
                setExpectedTeamSize(4);
                setWeeklyMeetingHours(5);
                setRequirements([
                  { skillId: 'sk-pytorch', minProficiency: 4, roleName: 'Perception Lead', isRequired: true },
                  { skillId: 'sk-python', minProficiency: 4, roleName: 'ML Engineer', isRequired: true },
                  { skillId: 'sk-fastapi', minProficiency: 3, roleName: 'Inference API Lead', isRequired: true },
                  { skillId: 'sk-docker', minProficiency: 3, roleName: 'Infrastructure Lead', isRequired: false },
                ]);
              }}
            >
              AI / Machine Learning
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '0.78rem', padding: '6px 10px' }}
              onClick={() => {
                setTitle('FinFlow: Peer-to-Peer Micro-Lending Portal');
                setDescription('Micro-lending web portal with automated risk scoring, ledger persistence, and transparent repayment tracking.');
                setCategory('FinTech');
                setExpectedTeamSize(4);
                setWeeklyMeetingHours(4);
                setRequirements([
                  { skillId: 'sk-react', minProficiency: 4, roleName: 'Frontend Lead', isRequired: true },
                  { skillId: 'sk-nodejs', minProficiency: 4, roleName: 'Backend API Lead', isRequired: true },
                  { skillId: 'sk-postgres', minProficiency: 3, roleName: 'Database Architect', isRequired: true },
                ]);
              }}
            >
              FinTech Web Platform
            </button>
          </div>
        </div>

        {error && (
          <div style={{
            padding: '10px 14px',
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--danger)',
            borderRadius: '6px',
            border: '1px solid var(--danger-border)',
            marginBottom: '16px',
            fontSize: '0.85rem',
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '5px' }}>Project Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. HealthPulse: Patient Telemetry Monitor"
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '5px' }}>Description *</label>
            <textarea
              required
              rows="4"
              placeholder="Describe the project goals, technical stack, and deliverables..."
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>Category</label>
              <select value={category} onChange={e => setCategory(e.target.value)}>
                <option value="Web Development">Web Development</option>
                <option value="AI/ML">AI/ML</option>
                <option value="FinTech">FinTech</option>
                <option value="IoT">IoT</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>Team Size</label>
              <input type="number" min="2" max="8" value={expectedTeamSize} onChange={e => setExpectedTeamSize(e.target.value)} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>Weekly Sync (hrs)</label>
              <input type="number" min="1" max="15" value={weeklyMeetingHours} onChange={e => setWeeklyMeetingHours(e.target.value)} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>Deadline</label>
              <input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} />
            </div>
          </div>

          {/* Skill Requirements */}
          <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: '600' }}>Skill Requirements</label>
              <button type="button" onClick={addRequirement} className="btn btn-secondary" style={{ padding: '5px 10px', fontSize: '0.78rem' }}>
                <Plus size={13} />
                <span>Add Skill</span>
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {requirements.map((req, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1.3fr 1.2fr 100px 36px',
                    gap: '8px',
                    alignItems: 'center',
                  }}
                >
                  <select value={req.skillId} onChange={e => updateRequirement(idx, 'skillId', e.target.value)}>
                    {availableSkills.map(sk => (
                      <option key={sk.id} value={sk.id}>{sk.name}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Role name"
                    value={req.roleName}
                    onChange={e => updateRequirement(idx, 'roleName', e.target.value)}
                  />
                  <select value={req.minProficiency} onChange={e => updateRequirement(idx, 'minProficiency', Number(e.target.value))}>
                    {[1, 2, 3, 4, 5].map(lvl => (
                      <option key={lvl} value={lvl}>Lvl {lvl}+</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeRequirement(idx)}
                    style={{ padding: '8px', color: 'var(--text-muted)', display: 'flex', justifyContent: 'center' }}
                    aria-label="Remove skill"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid var(--border-light)', paddingTop: '16px' }}>
            <Link href="/projects" className="btn btn-secondary">Cancel</Link>
            <button type="submit" disabled={loading} className="btn btn-primary">
              <SlidersHorizontal size={14} />
              <span>{loading ? 'Creating...' : 'Create & Open Matches'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

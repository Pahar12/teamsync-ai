'use client';

import { useState, useEffect } from 'react';
import {
  SlidersHorizontal,
  Users,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Plus,
  Trash2,
} from 'lucide-react';
import { evaluateTeamMatch } from '@/services/matching';
import UserAvatar from '@/components/common/UserAvatar';

export default function WhatIfSimulator({ project, initialCandidates = [] }) {
  const [weights, setWeights] = useState({
    skills: 40,
    availability: 25,
    interest: 15,
    role: 10,
    workload: 10,
  });

  const [selectedMemberIds, setSelectedMemberIds] = useState(
    initialCandidates.slice(0, project?.expectedTeamSize || 4).map(c => c.id)
  );

  const [evaluation, setEvaluation] = useState(null);
  const [weightWarning, setWeightWarning] = useState('');

  const totalWeight = Number(weights.skills) + Number(weights.availability) + Number(weights.interest) + Number(weights.role) + Number(weights.workload);

  useEffect(() => {
    if (totalWeight !== 100) {
      setWeightWarning(`Weights must sum to 100%. Current total: ${totalWeight}%`);
      return;
    }
    setWeightWarning('');

    const normalizedWeights = {
      skills: weights.skills / 100,
      availability: weights.availability / 100,
      interest: weights.interest / 100,
      role: weights.role / 100,
      workload: weights.workload / 100,
    };

    const chosenMembers = initialCandidates.filter(c => selectedMemberIds.includes(c.id));

    try {
      const res = evaluateTeamMatch(project, chosenMembers, normalizedWeights);
      setEvaluation(res);
    } catch (err) {
      console.error('Calculation error:', err);
    }
  }, [weights, selectedMemberIds, initialCandidates, project, totalWeight]);

  const handleSliderChange = (field, val) => {
    setWeights(prev => ({ ...prev, [field]: Number(val) }));
  };

  const toggleMember = (id) => {
    if (selectedMemberIds.includes(id)) {
      if (selectedMemberIds.length <= 1) {
        alert('A team must have at least 1 member');
        return;
      }
      setSelectedMemberIds(selectedMemberIds.filter(mId => mId !== id));
    } else {
      if (selectedMemberIds.length >= (project?.expectedTeamSize || 4) + 1) {
        alert(`Maximum simulation capacity reached (${(project?.expectedTeamSize || 4) + 1} candidates max)`);
        return;
      }
      setSelectedMemberIds([...selectedMemberIds, id]);
    }
  };

  const resetWeights = () => {
    setWeights({
      skills: 40,
      availability: 25,
      interest: 15,
      role: 10,
      workload: 10,
    });
  };

  const selectedMembers = initialCandidates.filter(c => selectedMemberIds.includes(c.id));
  const unselectedCandidates = initialCandidates.filter(c => !selectedMemberIds.includes(c.id));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <SlidersHorizontal size={18} color="var(--primary)" />
              <h2 style={{ fontSize: '1.1rem', fontWeight: '600' }}>Match Weight Simulator</h2>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Adjust criteria weights and swap candidates to see how team compatibility changes.
            </p>
          </div>

          <button onClick={resetWeights} className="btn btn-secondary" style={{ fontSize: '0.8rem' }}>
            <RefreshCw size={13} />
            <span>Reset Weights</span>
          </button>
        </div>

        {weightWarning && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 12px',
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--danger)',
            borderRadius: '6px',
            border: '1px solid var(--danger-border)',
            fontSize: '0.82rem',
            marginBottom: '14px',
          }}>
            <AlertTriangle size={15} />
            <span>{weightWarning}</span>
          </div>
        )}

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '16px',
          padding: '14px',
          backgroundColor: 'var(--bg-page)',
          border: '1px solid var(--border-light)',
          borderRadius: '6px',
        }}>
          {[
            { key: 'skills', label: 'Skills (S)', val: weights.skills },
            { key: 'availability', label: 'Availability (A)', val: weights.availability },
            { key: 'interest', label: 'Interest (I)', val: weights.interest },
            { key: 'role', label: 'Role Fit (R)', val: weights.role },
            { key: 'workload', label: 'Workload (W)', val: weights.workload },
          ].map(item => (
            <div key={item.key}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: '600', marginBottom: '6px' }}>
                <span>{item.label}</span>
                <span className="tabular-nums" style={{ color: 'var(--primary)' }}>{item.val}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={item.val}
                onChange={(e) => handleSliderChange(item.key, e.target.value)}
                style={{ width: '100%', accentColor: 'var(--primary)', padding: 0, border: 'none' }}
              />
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
        {/* Left: Score & Breakdown */}
        <div className="card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
            <span style={{ fontSize: '0.76rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)' }}>
              Simulated Team Score
            </span>
            <span className="badge badge-gray tabular-nums" style={{ fontFamily: 'var(--font-mono)' }}>
              {weights.skills}S + {weights.availability}A + {weights.interest}I + {weights.role}R + {weights.workload}W
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '14px', marginBottom: '20px' }}>
            <div className="tabular-nums" style={{ fontSize: '2.75rem', fontWeight: '700', lineHeight: 1, color: 'var(--primary)' }}>
              {evaluation?.overallScore || 0}%
            </div>
            <div>
              <div style={{ fontWeight: '600', fontSize: '0.95rem', color: (evaluation?.overallScore || 0) >= 75 ? 'var(--success)' : 'var(--warning)' }}>
                {(evaluation?.overallScore || 0) >= 85 ? 'Strong Team Fit' : (evaluation?.overallScore || 0) >= 70 ? 'Balanced Composition' : 'Capability Gaps'}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {selectedMembers.length} of {project?.expectedTeamSize || 4} target members
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
            {[
              { label: 'Skill Coverage (S)', score: evaluation?.components?.skillScore || 0, color: 'var(--primary)' },
              { label: 'Availability Overlap (A)', score: evaluation?.components?.availabilityScore || 0, color: '#27272a' },
              { label: 'Interest Alignment (I)', score: evaluation?.components?.interestScore || 0, color: 'var(--success)' },
              { label: 'Role Coverage (R)', score: evaluation?.components?.roleScore || 0, color: 'var(--warning)' },
              { label: 'Workload Capacity (W)', score: evaluation?.components?.workloadScore || 0, color: '#52525b' },
            ].map(bar => (
              <div key={bar.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                  <span style={{ fontWeight: '500' }}>{bar.label}</span>
                  <span className="tabular-nums" style={{ fontWeight: '600' }}>{bar.score}%</span>
                </div>
                <div style={{ width: '100%', height: '6px', background: 'var(--bg-subtle)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ width: `${bar.score}%`, height: '100%', background: bar.color, transition: 'width 0.2s ease' }} />
                </div>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '14px' }}>
            <h4 style={{ fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>
              Match Rationale
            </h4>
            {evaluation?.explanations?.reasons?.map((r, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '7px', fontSize: '0.81rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                <CheckCircle2 size={14} color="var(--success)" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{r}</span>
              </div>
            ))}
            {evaluation?.explanations?.improvements?.map((imp, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '7px', fontSize: '0.81rem', color: 'var(--danger)', marginTop: '6px' }}>
                <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{imp}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Members & Pool */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="card" style={{ padding: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <Users size={16} color="var(--primary)" />
                <h3 style={{ fontSize: '0.95rem', fontWeight: '600' }}>Simulated Team ({selectedMembers.length})</h3>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {selectedMembers.map(member => (
                <div
                  key={member.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '9px 12px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-light)',
                    backgroundColor: 'var(--bg-page)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <UserAvatar user={member} size={32} />
                    <div>
                      <div style={{ fontWeight: '600', fontSize: '0.85rem' }}>{member.name}</div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                        {member.studentProfile?.department} · Yr {member.studentProfile?.academicYear} · {member.studentProfile?.weeklyAvailabilityHours || 15}h/wk
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => toggleMember(member.id)}
                    className="btn btn-secondary"
                    style={{ padding: '5px 9px', fontSize: '0.74rem', color: 'var(--danger)' }}
                    title="Remove from simulated team"
                  >
                    <Trash2 size={12} />
                    <span>Remove</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: '600' }}>Candidate Pool ({unselectedCandidates.length})</h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Add to test fit</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto' }}>
              {unselectedCandidates.slice(0, 8).map(candidate => (
                <div
                  key={candidate.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-light)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                    <UserAvatar user={candidate} size={28} />
                    <div>
                      <div style={{ fontWeight: '600', fontSize: '0.82rem' }}>{candidate.name}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {(candidate.userSkills || []).slice(0, 3).map(s => s.skill?.name || s.skillName).join(', ')}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => toggleMember(candidate.id)}
                    className="btn btn-primary"
                    style={{ padding: '4px 9px', fontSize: '0.74rem' }}
                  >
                    <Plus size={12} />
                    <span>Add</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

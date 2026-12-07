'use client';

import { useState, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  CheckCircle2,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import Logo from '../../components/common/Logo';

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect') || '/dashboard';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('STUDENT');
  const [department, setDepartment] = useState('Computer Science');
  const [academicYear, setAcademicYear] = useState(3);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const passwordStrength = useMemo(() => {
    if (!password) return { score: 0, label: '', color: '#e4e4e7' };
    let score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 10) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password) || (/[A-Z]/.test(password) && /[a-z]/.test(password))) score += 1;

    switch (score) {
      case 1: return { score: 1, label: 'Weak', color: '#dc2626' };
      case 2: return { score: 2, label: 'Fair', color: '#d97706' };
      case 3: return { score: 3, label: 'Good', color: '#2563eb' };
      case 4: return { score: 4, label: 'Strong', color: '#15803d' };
      default: return { score: 0, label: '', color: '#e4e4e7' };
    }
  }, [password]);

  const passwordsMatch = password.length > 0 && confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    const cleanEmail = email.trim();

    if (!cleanName || cleanName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          password,
          role,
          department,
          academicYear: Number(academicYear),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Registration failed. Please try again.');
        setLoading(false);
        return;
      }

      window.location.assign(redirectUrl);
    } catch (err) {
      setError(err.message || 'Unable to connect to authentication server.');
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ width: '100%', maxWidth: '440px', padding: '28px' }}>
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '1.35rem', fontWeight: '700', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
          Create your account
        </h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
          Set up your student or project owner profile to join a team.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 12px',
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--danger)',
            border: '1px solid var(--danger-border)',
            borderRadius: '6px',
            marginBottom: '16px',
            fontSize: '0.825rem',
          }}
        >
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Account Type */}
        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '6px' }}>
            Role
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            {[
              { id: 'STUDENT', title: 'Student', sub: 'Team contributor' },
              { id: 'PROJECT_OWNER', title: 'Project Owner', sub: 'Sponsor / Lead' },
            ].map(opt => {
              const active = role === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRole(opt.id)}
                  style={{
                    padding: '9px 11px',
                    borderRadius: '6px',
                    border: active ? '1.5px solid var(--primary)' : '1px solid var(--border-medium)',
                    background: active ? 'var(--primary-light)' : '#ffffff',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ fontSize: '0.82rem', fontWeight: '600', color: active ? 'var(--primary)' : 'var(--text-primary)' }}>
                    {opt.title}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{opt.sub}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Full Name */}
        <div>
          <label htmlFor="reg-name" style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>
            Full name
          </label>
          <div style={{ position: 'relative' }}>
            <User size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)', pointerEvents: 'none' }} />
            <input
              id="reg-name"
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Maya Lin"
              style={{ paddingLeft: '34px' }}
            />
          </div>
        </div>

        {/* Email */}
        <div>
          <label htmlFor="reg-email" style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>
            Email address
          </label>
          <div style={{ position: 'relative' }}>
            <Mail size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)', pointerEvents: 'none' }} />
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              placeholder="you@university.edu"
              style={{ paddingLeft: '34px' }}
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <label htmlFor="reg-password" style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>
            Password
          </label>
          <div style={{ position: 'relative' }}>
            <Lock size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)', pointerEvents: 'none' }} />
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              placeholder="At least 6 characters"
              style={{ paddingLeft: '34px', paddingRight: '38px' }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
                padding: '4px',
                display: 'flex',
              }}
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          {password.length > 0 && (
            <div style={{ marginTop: '6px' }}>
              <div style={{ display: 'flex', gap: '4px', height: '3px', marginBottom: '4px' }}>
                {[1, 2, 3, 4].map((step) => (
                  <div
                    key={step}
                    style={{
                      flex: 1,
                      borderRadius: '2px',
                      backgroundColor: passwordStrength.score >= step ? passwordStrength.color : '#e4e4e7',
                    }}
                  />
                ))}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Strength: <strong style={{ color: passwordStrength.color }}>{passwordStrength.label}</strong>
              </div>
            </div>
          )}
        </div>

        {/* Confirm Password */}
        <div>
          <label htmlFor="reg-confirm-password" style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '5px' }}>
            Confirm password
          </label>
          <div style={{ position: 'relative' }}>
            <Lock size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)', pointerEvents: 'none' }} />
            <input
              id="reg-confirm-password"
              type={showPassword ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (error) setError('');
              }}
              placeholder="Re-enter password"
              style={{
                paddingLeft: '34px',
                paddingRight: '34px',
                borderColor: passwordsMismatch ? 'var(--danger)' : passwordsMatch ? 'var(--success)' : undefined,
              }}
            />
            {passwordsMatch && (
              <CheckCircle2 size={15} style={{ position: 'absolute', right: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--success)' }} />
            )}
          </div>
          {passwordsMismatch && (
            <div style={{ fontSize: '0.74rem', color: 'var(--danger)', marginTop: '4px' }}>
              Passwords do not match.
            </div>
          )}
        </div>

        {/* Department & Year */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div>
            <label htmlFor="reg-dept" style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '4px' }}>
              Department
            </label>
            <select id="reg-dept" value={department} onChange={(e) => setDepartment(e.target.value)}>
              <option value="Computer Science">Computer Science</option>
              <option value="Data Science">Data Science</option>
              <option value="Software Engineering">Software Eng.</option>
              <option value="Information Systems">Info Systems</option>
              <option value="Electrical Engineering">Electrical Eng.</option>
              <option value="Design & Media">Design & Media</option>
            </select>
          </div>

          <div>
            <label htmlFor="reg-year" style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '4px' }}>
              Academic year
            </label>
            <select id="reg-year" value={academicYear} onChange={(e) => setAcademicYear(Number(e.target.value))}>
              <option value={1}>1st Year</option>
              <option value={2}>2nd Year</option>
              <option value={3}>3rd Year</option>
              <option value={4}>4th Year</option>
              <option value={5}>Graduate</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || passwordsMismatch}
          className="btn btn-primary"
          style={{ width: '100%', padding: '10px', marginTop: '4px' }}
        >
          {loading ? (
            <>
              <Loader2 size={15} className="animate-spin" />
              <span>Creating account...</span>
            </>
          ) : (
            <>
              <span>Create account</span>
              <ArrowRight size={15} />
            </>
          )}
        </button>
      </form>

      <div style={{ textAlign: 'center', marginTop: '18px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
        Already have an account?{' '}
        <Link
          href={`/login${redirectUrl !== '/dashboard' ? `?redirect=${encodeURIComponent(redirectUrl)}` : ''}`}
          style={{ fontWeight: '600', color: 'var(--primary)' }}
        >
          Sign in
        </Link>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: 'var(--bg-page)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '24px',
    }}>
      <div style={{ maxWidth: '440px', width: '100%', margin: '0 auto' }}>
        <Link href="/" style={{ display: 'inline-flex', alignItems: 'center' }}>
          <Logo size={26} textSize="1rem" />
        </Link>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '24px 0' }}>
        <Suspense fallback={
          <div className="card" style={{ width: '100%', maxWidth: '440px', padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading registration form...
          </div>
        }>
          <RegisterForm />
        </Suspense>
      </div>

      <div style={{ maxWidth: '440px', width: '100%', margin: '0 auto', display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
        <Link href="/">← Back to home</Link>
        <span>TeamSync</span>
      </div>
    </div>
  );
}

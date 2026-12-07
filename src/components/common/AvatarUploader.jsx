'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import {
  Camera,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Trash2,
  Link2,
} from 'lucide-react';
import UserAvatar from './UserAvatar';

/**
 * Resizes and center-crops an uploaded image file to a crisp 256x256 JPEG Data URL
 * so it uploads fast and stores cleanly in Supabase PostgreSQL.
 */
function resizeImageToDataUrl(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = maxSize;
        canvas.height = maxSize;
        const ctx = canvas.getContext('2d');

        // Center-crop square from original image
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, maxSize, maxSize);
        const compressed = canvas.toDataURL('image/jpeg', 0.85);
        resolve(compressed);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function AvatarUploader({ user, onSaved, compact = false }) {
  const fileInputRef = useRef(null);
  const [isEditing, setIsEditing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(user?.avatarUrl || '');
  const [urlInput, setUrlInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [bannerSuccess, setBannerSuccess] = useState(false);

  const handleOpen = () => {
    setPreviewUrl(user?.avatarUrl || '');
    setUrlInput(user?.avatarUrl && user.avatarUrl.startsWith('http') ? user.avatarUrl : '');
    setError('');
    setSuccess('');
    setIsEditing(true);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WebP, or GIF).');
      return;
    }

    setError('');
    try {
      const dataUrl = await resizeImageToDataUrl(file, 256);
      setPreviewUrl(dataUrl);
      setUrlInput('');
    } catch (err) {
      setError(err.message || 'Could not process the selected image.');
    }
  };

  const handleApplyUrl = () => {
    const clean = urlInput.trim();
    if (!clean) return;
    if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
      setError('Image URL must start with http:// or https://');
      return;
    }
    setError('');
    setPreviewUrl(clean);
  };

  const handleSave = async (nextUrl = previewUrl) => {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatarUrl: nextUrl || null }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save profile photo.');
        setSaving(false);
        return;
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('teamsync-user-updated', { detail: data.user }));
      }
      if (onSaved) onSaved(data.user);

      setSuccess('Photo saved and synced across TeamSync!');
      setBannerSuccess(true);
      setTimeout(() => {
        setIsEditing(false);
        setSuccess('');
      }, 650);
      setTimeout(() => setBannerSuccess(false), 4500);
    } catch (err) {
      setError(err.message || 'Network error while saving photo.');
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <>
      {/* Trigger Card / Avatar Badge */}
      {compact ? (
        <button
          type="button"
          onClick={handleOpen}
          title="Update your profile photo"
          style={{
            position: 'relative',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            padding: 0,
            border: 'none',
            background: 'none',
          }}
        >
          <UserAvatar user={user} size={60} />
          <span
            style={{
              position: 'absolute',
              bottom: '-2px',
              right: '-2px',
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: '#c25e38',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid #f8f6f1',
              boxShadow: '0 2px 6px rgba(28, 25, 23, 0.2)',
            }}
          >
            <Camera size={12} />
          </span>
        </button>
      ) : (
        <div
          className="card"
          style={{
            padding: '18px 22px',
            marginBottom: '26px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            background: 'linear-gradient(135deg, #ffffff 0%, #fbf8f4 100%)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ position: 'relative' }}>
              <UserAvatar user={user} size={64} />
              <span
                style={{
                  position: 'absolute',
                  bottom: '-2px',
                  right: '-2px',
                  width: '22px',
                  height: '22px',
                  borderRadius: '50%',
                  backgroundColor: '#c25e38',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '2px solid #ffffff',
                }}
              >
                <Camera size={11} />
              </span>
            </div>

            <div>
              <div style={{ fontSize: '1rem', fontWeight: '700', color: '#1c1917' }}>
                {user.name}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#78716c', marginTop: '2px' }}>
                {bannerSuccess ? (
                  <span style={{ color: '#0f766e', fontWeight: '600' }}>
                    ✓ Photo saved and synced across TeamSync!
                  </span>
                ) : user.avatarUrl ? (
                  'Your profile image is synced across teams, matches, navbar, and reviews.'
                ) : (
                  'Upload your photo so teammates can recognize you across workspaces and matches.'
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button
              type="button"
              onClick={handleOpen}
              className="btn btn-secondary"
              style={{ padding: '8px 16px', fontSize: '0.825rem' }}
            >
              <Camera size={15} />
              <span>{user.avatarUrl ? 'Change Photo' : 'Upload Photo'}</span>
            </button>
            <Link href="/profile" className="btn btn-secondary" style={{ padding: '8px 14px', fontSize: '0.825rem' }}>
              Edit Full Profile
            </Link>
          </div>
        </div>
      )}

      {/* Upload & Crop Modal */}
      {isEditing && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            backgroundColor: 'rgba(28, 25, 23, 0.45)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => !saving && setIsEditing(false)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '460px',
              backgroundColor: '#ffffff',
              borderRadius: '18px',
              border: '1px solid #e7e2da',
              boxShadow: '0 20px 44px rgba(28, 25, 23, 0.16)',
              padding: '26px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '800', color: '#1c1917' }}>
                  Update Profile Photo
                </h3>
                <p style={{ fontSize: '0.8rem', color: '#78716c', marginTop: '2px' }}>
                  Visible in Navbar, Teams, Match Analyzer, and Peer Reviews.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !saving && setIsEditing(false)}
                style={{ padding: '6px', borderRadius: '8px', color: '#78716c' }}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {error && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 12px',
                backgroundColor: '#fef2f2',
                color: '#991b1b',
                border: '1px solid #fecaca',
                borderRadius: '8px',
                marginBottom: '14px',
                fontSize: '0.8rem',
              }}>
                <AlertCircle size={15} />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 12px',
                backgroundColor: '#f0fdfa',
                color: '#0f766e',
                border: '1px solid #99f6e4',
                borderRadius: '8px',
                marginBottom: '14px',
                fontSize: '0.8rem',
                fontWeight: '600',
              }}>
                <CheckCircle2 size={15} />
                <span>{success}</span>
              </div>
            )}

            {/* Live Preview & Upload Trigger */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '14px',
              padding: '20px',
              backgroundColor: '#faf8f5',
              borderRadius: '14px',
              border: '1px dashed #d6cfc5',
              marginBottom: '16px',
            }}>
              <UserAvatar src={previewUrl} name={user.name} size={96} />

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn btn-primary"
                  style={{ padding: '8px 16px', fontSize: '0.825rem' }}
                >
                  <Upload size={15} />
                  <span>Choose Image File</span>
                </button>

                {previewUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewUrl('');
                      setUrlInput('');
                    }}
                    className="btn btn-secondary"
                    style={{ padding: '8px 12px', fontSize: '0.825rem', color: '#b91c1c' }}
                  >
                    <Trash2 size={14} />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              <span style={{ fontSize: '0.72rem', color: '#78716c' }}>
                PNG, JPG, or WebP — automatically cropped & optimized (256×256)
              </span>
            </div>

            {/* Optional Image URL Input */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '600', color: '#57534e', marginBottom: '6px' }}>
                Or paste a direct image URL
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <div style={{ position: 'relative', flex: 1 }}>
                  <Link2 size={14} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#a8a29e' }} />
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://example.com/photo.jpg"
                    style={{ paddingLeft: '32px', fontSize: '0.825rem' }}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyUrl}
                  className="btn btn-secondary"
                  style={{ padding: '8px 12px', fontSize: '0.8rem', whiteSpace: 'nowrap' }}
                >
                  Preview
                </button>
              </div>
            </div>

            {/* Footer Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid #e7e2da', paddingTop: '16px' }}>
              <button
                type="button"
                disabled={saving}
                onClick={() => setIsEditing(false)}
                className="btn btn-secondary"
                style={{ padding: '9px 16px', fontSize: '0.85rem' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(previewUrl)}
                className="btn btn-primary"
                style={{ padding: '9px 20px', fontSize: '0.85rem' }}
              >
                {saving ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Photo</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

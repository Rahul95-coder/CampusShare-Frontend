import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  User, Mail, BookOpen, Phone, Edit3, Save, X, Lock,
  ShieldCheck, Star, Package, ArrowLeft, CheckCircle,
  AlertCircle, Camera, Award, Calendar
} from 'lucide-react';

// ─── Helpers ────────────────────────────────────────────────────────────────

// Returns initials avatar background as a gradient based on name
const nameToGradient = (name = '') => {
  const colors = [
    ['#8b5cf6', '#6d28d9'],
    ['#06b6d4', '#0891b2'],
    ['#f43f5e', '#e11d48'],
    ['#10b981', '#059669'],
    ['#f59e0b', '#d97706'],
    ['#3b82f6', '#2563eb'],
  ];
  const idx = name.charCodeAt(0) % colors.length;
  return `linear-gradient(135deg, ${colors[idx][0]}, ${colors[idx][1]})`;
};

const initials = (name = '') =>
  name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

// ─── Sub-components ──────────────────────────────────────────────────────────

const Toast = ({ msg, type }) => {
  if (!msg) return null;
  const isErr = type === 'error';
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '0.5rem',
      background: isErr ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.12)',
      border: `1px solid ${isErr ? 'var(--error)' : 'var(--success)'}`,
      color: isErr ? 'var(--error-text)' : 'var(--success)',
      padding: '0.65rem 1rem', borderRadius: 'var(--radius-sm)',
      fontSize: '0.85rem', marginBottom: '1rem'
    }}>
      {isErr ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
      {msg}
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, color }) => (
  <div className="glass-panel" style={{
    padding: '1.25rem', textAlign: 'center',
    border: `1px solid var(--glass-border)`,
    borderRadius: 'var(--radius-md)', flex: 1
  }}>
    <div style={{
      width: '40px', height: '40px', borderRadius: '50%',
      background: `${color}22`, display: 'flex',
      alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.5rem'
    }}>
      <Icon size={18} color={color} />
    </div>
    <div style={{ fontSize: '1.6rem', fontWeight: '800', color: 'var(--text-primary)' }}>{value}</div>
    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>{label}</div>
  </div>
);

// ─── Main Component ──────────────────────────────────────────────────────────

const Profile = ({ onBack }) => {
  const { user, token, API_URL, login } = useAuth();

  // Full profile fetched from server (has bio, phone, stats etc.)
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({ listings: 0, asLender: 0, asBorrower: 0 });
  const [loading, setLoading] = useState(true);

  // Edit mode
  const [editMode, setEditMode] = useState(false);
  const [formName, setFormName] = useState('');
  const [formCollege, setFormCollege] = useState('');
  const [formBio, setFormBio] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formAvatar, setFormAvatar] = useState('');
  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ text: '', type: '' });

  // Password change
  const [showPwSection, setShowPwSection] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState({ text: '', type: '' });

  const [earnings, setEarnings] = useState(null);

  // ── Fetch full profile + stats + earnings ────────────────────────────
  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const [meRes, itemsRes, rentalsRes, earningsRes] = await Promise.all([
          fetch(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(`${API_URL}/items?ownerOnly=true`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(`${API_URL}/rentals`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(`${API_URL}/rentals/earnings`, { headers: { Authorization: `Bearer ${token}` } }),
        ]);

        const meData = await meRes.json();
        const itemsData = await itemsRes.json();
        const rentalsData = await rentalsRes.json();
        const earningsData = await earningsRes.json();

        if (meData.success) {
          setProfile(meData.data);
          setFormName(meData.data.name || '');
          setFormCollege(meData.data.college || '');
          setFormBio(meData.data.bio || '');
          setFormPhone(meData.data.phone || '');
          setFormAvatar(meData.data.avatar || '');
        }

        if (itemsData.success && rentalsData.success) {
          const rentals = rentalsData.data || [];
          setStats({
            listings: itemsData.data.length,
            asLender: rentals.filter(r => r.lenderId?._id === meData.data?._id || r.lenderId === meData.data?._id).length,
            asBorrower: rentals.filter(r => r.borrowerId?._id === meData.data?._id || r.borrowerId === meData.data?._id).length,
          });
        }

        if (earningsData.success) {
          setEarnings(earningsData.data);
        }
      } catch (err) {
        console.error('Profile fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [token, API_URL]);

  // ── Save profile ────────────────────────────────────────────────────────
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setProfileMsg({ text: '', type: '' });
    try {
      const res = await fetch(`${API_URL}/auth/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: formName, college: formCollege, bio: formBio, phone: formPhone, avatar: formAvatar }),
      });
      const data = await res.json();
      if (data.success) {
        setProfile(prev => ({ ...prev, ...data.data }));
        setEditMode(false);
        setProfileMsg({ text: 'Profile updated successfully!', type: 'success' });
      } else {
        setProfileMsg({ text: data.message || 'Update failed', type: 'error' });
      }
    } catch {
      setProfileMsg({ text: 'Connection error. Try again.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  // ── Change password ─────────────────────────────────────────────────────
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg({ text: '', type: '' });
    if (newPw !== confirmPw) {
      return setPwMsg({ text: 'New passwords do not match', type: 'error' });
    }
    if (newPw.length < 6) {
      return setPwMsg({ text: 'New password must be at least 6 characters', type: 'error' });
    }
    setPwSaving(true);
    try {
      const res = await fetch(`${API_URL}/auth/change-password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      });
      const data = await res.json();
      if (data.success) {
        setPwMsg({ text: 'Password changed successfully!', type: 'success' });
        setCurrentPw(''); setNewPw(''); setConfirmPw('');
        setShowPwSection(false);
      } else {
        setPwMsg({ text: data.message || 'Password change failed', type: 'error' });
      }
    } catch {
      setPwMsg({ text: 'Connection error. Try again.', type: 'error' });
    } finally {
      setPwSaving(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="app-container" style={{ padding: '4rem 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
        <div style={{
          width: '36px', height: '36px', border: '3px solid var(--bg-tertiary)',
          borderTopColor: 'var(--primary)', borderRadius: '50%',
          animation: 'spin 0.8s linear infinite', margin: '0 auto 1rem'
        }} />
        Loading profile...
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  const displayName = profile?.name || user?.name || 'User';
  const memberSince = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
    : '';

  return (
    <div className="app-container" style={{ paddingBottom: '4rem' }}>

      {/* Back button */}
      <button
        onClick={onBack}
        className="btn btn-outline"
        style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '1.5rem', fontSize: '0.9rem' }}
      >
        <ArrowLeft size={16} /> Back
      </button>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.8fr', gap: '1.5rem', alignItems: 'start' }}>

        {/* ── LEFT: Avatar + Stats ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

          {/* Avatar Card */}
          <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center' }}>
            {/* Avatar */}
            <div style={{ position: 'relative', display: 'inline-block', marginBottom: '1rem' }}>
              {formAvatar && editMode ? (
                <img
                  src={formAvatar}
                  alt="Preview"
                  style={{ width: '90px', height: '90px', borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--primary)' }}
                  onError={e => { e.target.style.display = 'none'; }}
                />
              ) : profile?.avatar ? (
                <img
                  src={profile.avatar}
                  alt={displayName}
                  style={{ width: '90px', height: '90px', borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--primary)' }}
                  onError={e => { e.target.style.display = 'none'; }}
                />
              ) : (
                <div style={{
                  width: '90px', height: '90px', borderRadius: '50%',
                  background: nameToGradient(displayName),
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '2rem', fontWeight: '800', color: 'white',
                  boxShadow: '0 0 20px rgba(139,92,246,0.35)'
                }}>
                  {initials(displayName)}
                </div>
              )}
            </div>

            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '0.1rem' }}>{displayName}</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.4rem' }}>
              {profile?.college || ''}
            </p>

            {/* Trust Score badge */}
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
              background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.35)',
              borderRadius: '20px', padding: '0.3rem 0.85rem', marginBottom: '0.75rem'
            }}>
              <Star size={13} color="var(--warning)" fill="var(--warning)" />
              <span style={{ fontWeight: '700', color: 'var(--warning)', fontSize: '0.85rem' }}>
                {(profile?.trustScore || 5.0).toFixed(1)}
              </span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                Trust Score ({profile?.totalRatingsCount || 0} ratings)
              </span>
            </div>

            {/* Bio */}
            {profile?.bio && (
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontStyle: 'italic', marginBottom: '0.5rem' }}>
                "{profile.bio}"
              </p>
            )}

            {memberSince && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                <Calendar size={12} />
                Member since {memberSince}
              </div>
            )}
          </div>

          {/* Earnings Summary Card */}
          {earnings && (
            <div className="glass-panel" style={{ padding: '1.25rem', marginBottom: '0.75rem', border: '1px solid rgba(16, 185, 129, 0.25)', background: 'rgba(16, 185, 129, 0.04)' }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--success)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                💰 Lender Earnings Dashboard
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', textAlign: 'center' }}>
                <div style={{ background: 'var(--surface-faint)', padding: '0.75rem', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '1.3rem', fontWeight: '800', color: 'var(--success)' }}>₹{earnings.totalEarned || 0}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>TOTAL EARNED</div>
                </div>
                <div style={{ background: 'var(--surface-faint)', padding: '0.75rem', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '1.3rem', fontWeight: '800', color: 'var(--warning)' }}>₹{earnings.pendingEarnings || 0}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>PENDING (ACTIVE)</div>
                </div>
              </div>
            </div>
          )}

          {/* Stats Cards */}
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <StatCard icon={Package} label="My Listings" value={stats.listings} color="var(--primary)" />
            <StatCard icon={Award} label="As Lender" value={stats.asLender} color="var(--secondary)" />
          </div>
          <StatCard icon={ShieldCheck} label="As Borrower" value={stats.asBorrower} color="var(--success)" />
        </div>

        {/* ── RIGHT: Edit Form + Password ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

          {/* Profile Info Card */}
          <div className="glass-panel" style={{ padding: '1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '700' }}>Profile Details</h3>
              {!editMode ? (
                <button
                  onClick={() => { setEditMode(true); setProfileMsg({ text: '', type: '' }); }}
                  className="btn btn-outline"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}
                >
                  <Edit3 size={14} /> Edit
                </button>
              ) : (
                <button
                  onClick={() => { setEditMode(false); setProfileMsg({ text: '', type: '' }); }}
                  className="btn btn-outline"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.4rem 0.9rem', fontSize: '0.85rem', color: 'var(--error)' }}
                >
                  <X size={14} /> Cancel
                </button>
              )}
            </div>

            <Toast msg={profileMsg.text} type={profileMsg.type} />

            {editMode ? (
              <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* Avatar URL */}
                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Camera size={14} /> Profile Photo URL
                  </label>
                  <input
                    type="url"
                    className="form-input"
                    placeholder="https://example.com/your-photo.jpg"
                    value={formAvatar}
                    onChange={e => setFormAvatar(e.target.value)}
                  />
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    Paste a direct image URL (JPEG/PNG) to set your profile photo
                  </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <User size={14} /> Full Name *
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      value={formName}
                      onChange={e => setFormName(e.target.value)}
                      required
                      maxLength={60}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Phone size={14} /> Phone (optional)
                    </label>
                    <input
                      type="tel"
                      className="form-input"
                      placeholder="+91 XXXXX XXXXX"
                      value={formPhone}
                      onChange={e => setFormPhone(e.target.value)}
                      maxLength={20}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <BookOpen size={14} /> College / University *
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={formCollege}
                    onChange={e => setFormCollege(e.target.value)}
                    required
                    maxLength={120}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Bio <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>({formBio.length}/300)</span>
                  </label>
                  <textarea
                    className="form-input"
                    placeholder="Tell others a bit about yourself — your department, year, or what you usually rent/lend..."
                    value={formBio}
                    onChange={e => setFormBio(e.target.value)}
                    maxLength={300}
                    style={{ minHeight: '80px', resize: 'vertical' }}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}
                >
                  {saving ? 'Saving...' : <><Save size={15} /> Save Changes</>}
                </button>
              </form>
            ) : (
              /* View mode */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {[
                  { icon: User, label: 'Name', value: profile?.name },
                  { icon: Mail, label: 'Email', value: profile?.email },
                  { icon: BookOpen, label: 'College', value: profile?.college },
                  { icon: Phone, label: 'Phone', value: profile?.phone || '—' },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', padding: '0.75rem', background: 'var(--surface-faint)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-faint)' }}>
                    <div style={{ width: '32px', height: '32px', background: 'rgba(139,92,246,0.12)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Icon size={15} color="var(--primary)" />
                    </div>
                    <div>
                      <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.1rem' }}>{label}</p>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: '500' }}>{value || '—'}</p>
                    </div>
                  </div>
                ))}
                {profile?.bio && (
                  <div style={{ padding: '0.75rem', background: 'var(--surface-faint)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-faint)' }}>
                    <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Bio</p>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{profile.bio}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Change Password Card */}
          <div className="glass-panel" style={{ padding: '1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: showPwSection ? '1.25rem' : '0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Lock size={16} color="var(--primary)" />
                <h3 style={{ fontSize: '1.1rem', fontWeight: '700' }}>Change Password</h3>
              </div>
              <button
                onClick={() => { setShowPwSection(s => !s); setPwMsg({ text: '', type: '' }); }}
                className="btn btn-outline"
                style={{ padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}
              >
                {showPwSection ? 'Cancel' : 'Change'}
              </button>
            </div>

            {showPwSection && (
              <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <Toast msg={pwMsg.text} type={pwMsg.type} />

                <div className="form-group">
                  <label className="form-label">Current Password</label>
                  <input
                    type="password"
                    className="form-input"
                    placeholder="Enter current password"
                    value={currentPw}
                    onChange={e => setCurrentPw(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <input
                    type="password"
                    className="form-input"
                    placeholder="At least 6 characters"
                    value={newPw}
                    onChange={e => setNewPw(e.target.value)}
                    required
                    minLength={6}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm New Password</label>
                  <input
                    type="password"
                    className="form-input"
                    placeholder="Repeat new password"
                    value={confirmPw}
                    onChange={e => setConfirmPw(e.target.value)}
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={pwSaving}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}
                >
                  {pwSaving ? 'Updating...' : <><Lock size={14} /> Update Password</>}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Mobile responsive styles */}
      <style>{`
        @media (max-width: 768px) {
          .profile-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
};

export default Profile;

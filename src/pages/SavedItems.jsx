import React, { useState, useEffect } from 'react';
import { Heart, MapPin, Star, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SkeletonCard } from '../components/SkeletonLoader';

const SavedItems = ({ onSelectItem }) => {
  const { token, API_URL } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSavedItems();
  }, [token]);

  const fetchSavedItems = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/items/saved`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setItems(data.data);
    } catch (err) {
      console.error('Error fetching saved items:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUnsave = async (itemId, e) => {
    e.stopPropagation();
    try {
      const res = await fetch(`${API_URL}/items/${itemId}/save`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setItems(prev => prev.filter(item => item._id !== itemId));
    } catch (err) {
      console.error('Error removing from wishlist:', err);
    }
  };

  return (
    <div className="app-container" style={{ paddingBottom: '3rem' }}>

      {/* Page Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
        <div style={{
          width: '40px', height: '40px', borderRadius: '50%',
          background: 'rgba(244, 63, 94, 0.12)',
          border: '1px solid rgba(244, 63, 94, 0.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <Heart size={18} color="var(--accent)" fill="var(--accent)" />
        </div>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: '800', margin: 0 }} className="text-glow-primary">
            Saved Wishlist
          </h1>
        </div>
      </div>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '2rem' }}>
        {items.length} item{items.length !== 1 ? 's' : ''} bookmarked for future rentals
      </p>

      {loading ? (
        <div className="items-grid">
          <SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard />
        </div>
      ) : items.length === 0 ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '5rem 2rem', maxWidth: '480px', margin: '0 auto' }}>
          <div style={{
            width: '72px', height: '72px', borderRadius: '50%',
            background: 'rgba(244, 63, 94, 0.08)',
            border: '1px solid rgba(244, 63, 94, 0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 1.25rem'
          }}>
            <Heart size={32} color="var(--accent)" />
          </div>
          <h3 style={{ fontSize: '1.4rem', fontWeight: '700', marginBottom: '0.5rem' }}>
            Your Wishlist is Empty
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.6' }}>
            Click the ❤ heart icon on any marketplace item to save it here for quick access later.
          </p>
        </div>
      ) : (
        <div className="items-grid">
          {items.map(item => {
            const rateText = item.rentalRate?.period === 'daily'
              ? `₹${item.rentalRate?.amount}/day`
              : `₹${item.rentalRate?.amount}/${item.rentalRate?.period?.replace('ly', '')}`;

            return (
              <div
                key={item._id}
                className="glass-card"
                onClick={() => onSelectItem && onSelectItem(item._id)}
                style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', position: 'relative' }}
              >
                {/* Image */}
                <div style={{
                  height: '160px',
                  borderRadius: 'var(--radius-sm)',
                  background: item.imageUrl
                    ? `url(${item.imageUrl}) center/cover`
                    : 'var(--placeholder-gradient)',
                  marginBottom: '1rem',
                  border: '1px solid var(--border-faint)',
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'flex-end',
                  padding: '0.5rem',
                }}>
                  {!item.imageUrl && (
                    <div style={{
                      position: 'absolute', inset: 0, display: 'flex',
                      alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem'
                    }}>📦</div>
                  )}

                  {/* Unsave button */}
                  <button
                    onClick={(e) => handleUnsave(item._id, e)}
                    title="Remove from wishlist"
                    style={{
                      padding: '6px', borderRadius: '50%',
                      background: 'rgba(11, 15, 25, 0.75)',
                      backdropFilter: 'blur(4px)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      cursor: 'pointer', display: 'flex',
                      alignItems: 'center', justifyContent: 'center',
                      color: 'var(--accent)', transition: 'var(--transition)',
                      zIndex: 1,
                    }}
                  >
                    <Trash2 size={14} color="var(--accent)" />
                  </button>
                </div>

                {/* Info */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{
                      fontSize: '0.7rem', fontWeight: '700',
                      padding: '2px 8px', borderRadius: '20px',
                      background: 'rgba(139, 92, 246, 0.12)',
                      color: 'var(--primary)',
                      border: '1px solid rgba(139, 92, 246, 0.25)'
                    }}>
                      {item.category}
                    </span>
                    {item.condition && (
                      <span style={{
                        fontSize: '0.65rem', fontWeight: '700',
                        padding: '2px 6px', borderRadius: '4px',
                        background: 'rgba(6, 182, 212, 0.12)',
                        color: 'var(--secondary)',
                        border: '1px solid rgba(6, 182, 212, 0.25)'
                      }}>
                        {item.condition}
                      </span>
                    )}
                  </div>

                  <h3 style={{
                    fontSize: '1rem', fontWeight: '700', margin: 0,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                  }}>
                    {item.title}
                  </h3>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                    <MapPin size={12} style={{ color: 'var(--secondary)', flexShrink: 0 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.location}</span>
                  </div>

                  {/* Footer */}
                  <div style={{
                    display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center', marginTop: 'auto', paddingTop: '0.75rem',
                    borderTop: '1px solid var(--border-faint)'
                  }}>
                    <span style={{ fontSize: '1.05rem', fontWeight: '800', color: 'var(--text-primary)' }}>
                      {rateText}
                    </span>
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: '0.25rem',
                      background: 'rgba(245, 158, 11, 0.1)',
                      border: '1px solid rgba(245, 158, 11, 0.25)',
                      borderRadius: '20px', padding: '2px 8px'
                    }}>
                      <Star size={11} color="var(--warning)" fill="var(--warning)" />
                      <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--warning)' }}>
                        {(item.ownerId?.trustScore || 5.0).toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SavedItems;

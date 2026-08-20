import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Pencil, Trash2, MapPin, Eye, Star, AlertCircle, ShoppingBag, PlusCircle } from 'lucide-react';

const MyListings = ({ onEditItem, onBack, onSelectItem, onCreateNewListing }) => {
  const { token, API_URL } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchMyItems = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/items?ownerOnly=true`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setItems(data.data);
      } else {
        setError(data.message || 'Failed to retrieve your listings');
      }
    } catch (err) {
      setError('Connection to server failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyItems();
  }, [token]);

  const handleDeleteItem = async (itemId, title, status) => {
    if (status === 'rented') {
      alert(`Cannot delete "${title}" because it is currently rented to another student!`);
      return;
    }

    if (!window.confirm(`Are you sure you want to delete the listing: "${title}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const res = await fetch(`${API_URL}/items/${itemId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();

      if (data.success) {
        // Remove from list
        setItems(prev => prev.filter(item => item._id !== itemId));
        alert('Listing deleted successfully');
      } else {
        alert(data.message || 'Failed to delete listing');
      }
    } catch (err) {
      alert('Error communicating with server to delete listing');
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'available': return 'badge badge-available';
      case 'rented': return 'badge badge-rented';
      case 'maintenance': return 'badge badge-pending';
      default: return 'badge';
    }
  };

  return (
    <div className="app-container" style={{ paddingBottom: '3rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.25rem' }} className="text-glow-primary">My Listings</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage the items you publish for other students on campus.</p>
        </div>
        <button onClick={onCreateNewListing} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          <PlusCircle size={16} /> Publish New Item
        </button>
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid var(--error)', color: 'var(--error-text)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>Loading your inventory...</div>
      ) : items.length === 0 ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-secondary)' }}>
          <ShoppingBag size={48} style={{ margin: '0 auto 1.5rem', display: 'block', color: 'var(--text-muted)' }} />
          <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem', fontWeight: 'bold' }}>You haven't listed any items yet</p>
          <p style={{ fontSize: '0.85rem', marginBottom: '1.5rem' }}>Share your unused college items and help build a sustainable campus peer network!</p>
          <button onClick={onCreateNewListing} className="btn btn-primary">List Your First Item</button>
        </div>
      ) : (
        <div className="glass-panel" style={{ overflowX: 'auto', padding: '1rem' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--glass-border)', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                <th style={{ padding: '1rem 0.5rem' }}>Item Info</th>
                <th style={{ padding: '1rem 0.5rem' }}>Category</th>
                <th style={{ padding: '1rem 0.5rem' }}>Rates</th>
                <th style={{ padding: '1rem 0.5rem' }}>Security Deposit</th>
                <th style={{ padding: '1rem 0.5rem' }}>Current Status</th>
                <th style={{ padding: '1rem 0.5rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item._id} style={{ borderBottom: '1px solid var(--border-faint)', fontSize: '0.95rem' }}>
                  <td style={{ padding: '1.25rem 0.5rem' }}>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                      <div style={{
                        width: '45px',
                        height: '45px',
                        borderRadius: 'var(--radius-sm)',
                        background: item.imageUrl ? `url(${item.imageUrl}) center/cover` : 'var(--placeholder-gradient)',
                        border: '1px solid var(--border-faint)',
                        flexShrink: 0
                      }}></div>
                      <div>
                        <h4 style={{ fontWeight: 'bold', marginBottom: '0.15rem' }}>{item.title}</h4>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          <MapPin size={12} style={{ color: 'var(--secondary)' }} />
                          <span>{item.location}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  
                  <td style={{ padding: '1.25rem 0.5rem' }}>
                    <span style={{ fontSize: '0.85rem' }}>{item.category}</span>
                  </td>

                  <td style={{ padding: '1.25rem 0.5rem', fontWeight: 'bold', color: 'var(--secondary)' }}>
                    ₹{item.rentalRate.amount} <span style={{ fontSize: '0.75rem', fontWeight: 'normal', color: 'var(--text-secondary)' }}>/ {item.rentalRate.period}</span>
                  </td>

                  <td style={{ padding: '1.25rem 0.5rem' }}>
                    ₹{item.deposit}
                  </td>

                  <td style={{ padding: '1.25rem 0.5rem' }}>
                    <span className={getStatusBadgeClass(item.status)}>
                      {item.status}
                    </span>
                  </td>

                  <td style={{ padding: '1.25rem 0.5rem', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                      <button
                        onClick={() => onSelectItem(item._id)}
                        className="btn btn-outline"
                        style={{ padding: '0.4rem', borderRadius: '4px' }}
                        title="View Marketplace Listing"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        onClick={() => onEditItem(item._id)}
                        className="btn btn-outline"
                        style={{ padding: '0.4rem', borderRadius: '4px', borderColor: 'var(--primary)', color: 'var(--primary)' }}
                        title="Edit Details"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteItem(item._id, item.title, item.status)}
                        className="btn btn-outline"
                        style={{ padding: '0.4rem', borderRadius: '4px', borderColor: 'var(--accent)', color: 'var(--accent)' }}
                        title="Delete Listing"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default MyListings;

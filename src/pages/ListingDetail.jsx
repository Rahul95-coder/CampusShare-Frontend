import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, MapPin, Star, Calendar, ShieldCheck, Tag, FileText, Eye, Heart } from 'lucide-react';
import LoaderScreen from '../components/LoaderScreen';

const ListingDetail = ({ itemId, onBack, onSelectTransaction }) => {
  const { user, token, API_URL } = useAuth();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);

  // Booking states
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [requestLoading, setRequestLoading] = useState(false);
  const [totalCost, setTotalCost] = useState(0);

  useEffect(() => {
    const fetchItem = async () => {
      try {
        const res = await fetch(`${API_URL}/items/${itemId}`);
        const data = await res.json();
        if (data.success) {
          setItem(data.data);
        }
      } catch (err) {
        console.error('Error fetching item details:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchItem();
  }, [itemId, API_URL]);

  const handleToggleSave = async (e) => {
    e.stopPropagation();
    if (!token || !item) return;
    try {
      const res = await fetch(`${API_URL}/items/${itemId}/save`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setItem(prev => {
          const savedBy = prev.savedBy || [];
          const isSaved = savedBy.includes(user?._id);
          const updatedSavedBy = isSaved
            ? savedBy.filter(id => id !== user?._id)
            : [...savedBy, user?._id];
          return { ...prev, savedBy: updatedSavedBy };
        });
      }
    } catch (err) {
      console.error('Error toggling save:', err);
    }
  };

  // Recalculate cost when dates change
  useEffect(() => {
    if (!startDate || !endDate || !item) return;

    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (end < start) {
      setTotalCost(0);
      return;
    }

    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;

    let cost = item.rentalRate.amount * diffDays;
    
    if (item.rentalRate.period === 'weekly') {
      const diffWeeks = Math.ceil(diffDays / 7) || 1;
      cost = item.rentalRate.amount * diffWeeks;
    } else if (item.rentalRate.period === 'hourly') {
      const diffHours = Math.ceil(diffTime / (1000 * 60 * 60)) || 1;
      cost = item.rentalRate.amount * diffHours;
    }

    setTotalCost(cost);
  }, [startDate, endDate, item]);

  const handleRequestBooking = async (e) => {
    e.preventDefault();
    setBookingError('');
    
    if (!token) {
      setBookingError('Please sign in to request rentals');
      return;
    }

    if (!startDate || !endDate) {
      setBookingError('Please select both start and end dates');
      return;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (end < start) {
      setBookingError('End date cannot be earlier than start date');
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (start < today) {
      setBookingError('Start date cannot be in the past');
      return;
    }

    setRequestLoading(true);

    try {
      const res = await fetch(`${API_URL}/rentals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          itemId,
          startDate,
          endDate
        })
      });
      const data = await res.json();

      if (data.success) {
        setBookingSuccess(true);
        // Take user to the active transaction portal
        setTimeout(() => {
          onSelectTransaction(data.data._id);
        }, 1500);
      } else {
        setBookingError(data.message || 'Failed to submit rental request');
      }
    } catch (err) {
      setBookingError('Server connection error. Please try again.');
    } finally {
      setRequestLoading(false);
    }
  };

  if (loading) {
    return <LoaderScreen message="Fetching listing specification sheet..." />;
  }

  if (!item) {
    return (
      <div className="app-container" style={{ padding: '3rem 0', textAlign: 'center' }}>
        <p style={{ color: 'var(--error)', marginBottom: '1rem' }}>Listing not found</p>
        <button onClick={onBack} className="btn btn-outline">Go Back</button>
      </div>
    );
  }

  const isSaved = item.savedBy && user && item.savedBy.includes(user._id);

  return (
    <div className="app-container" style={{ paddingBottom: '3rem' }}>
      <button onClick={onBack} className="btn btn-outline" style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
        <ArrowLeft size={16} /> Back to Marketplace
      </button>

      <div className="dashboard-grid">
        {/* LEFT COLUMN: Item Spec Sheet */}
        <div>
          <div className="glass-panel" style={{ padding: '2rem', marginBottom: '1.5rem' }}>
            <div style={{
              height: '350px',
              borderRadius: 'var(--radius-md)',
              background: item.imageUrl ? `url(${item.imageUrl}) center/cover` : 'var(--placeholder-gradient)',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              padding: '1.5rem',
              marginBottom: '1.5rem',
              border: '1px solid var(--border-faint)',
              position: 'relative'
            }}>
              {!item.imageUrl && <h2 style={{ color: 'var(--text-muted)' }}>No Image Provided</h2>}
              
              {user && item.ownerId?._id !== user._id && (
                <button
                  onClick={handleToggleSave}
                  style={{
                    position: 'absolute',
                    top: '16px',
                    right: '16px',
                    padding: '10px',
                    borderRadius: '50%',
                    background: 'rgba(11, 15, 25, 0.8)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255,255,255,0.15)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                  title={isSaved ? "Remove from wishlist" : "Save to wishlist"}
                >
                  <Heart size={18} color={isSaved ? '#f43f5e' : '#94a3b8'} fill={isSaved ? '#f43f5e' : 'none'} />
                </button>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <span className="badge badge-pending" style={{ textTransform: 'none' }}>
                    {item.category}
                  </span>
                  {item.condition && (
                    <span style={{ fontSize: '0.75rem', fontWeight: 'bold', padding: '2px 8px', borderRadius: '6px', background: 'rgba(6, 182, 212, 0.15)', color: '#06b6d4', border: '1px solid rgba(6, 182, 212, 0.3)' }}>
                      Condition: {item.condition}
                    </span>
                  )}
                </div>
                
                <h1 style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }} className="text-glow-primary">
                  {item.title}
                </h1>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <MapPin size={16} style={{ color: 'var(--secondary)' }} /> {item.location}
                  </span>
                  <span>|</span>
                  <span>Original Value: ₹{item.originalPrice}</span>
                  <span>|</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Eye size={14} style={{ color: 'var(--text-muted)' }} /> {item.views || 1} views
                  </span>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--secondary)' }}>
                  ₹{item.rentalRate.amount}
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  per {item.rentalRate.period}
                </span>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border-faint)', paddingTop: '1.5rem', marginTop: '1.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FileText size={18} style={{ color: 'var(--primary)' }} /> Description
              </h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', fontSize: '0.95rem', whiteSpace: 'pre-line' }}>
                {item.description}
              </p>
            </div>

            {item.tags && item.tags.length > 0 && (
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1.5rem' }}>
                {item.tags.map((tag, idx) => (
                  <span key={idx} className="btn btn-outline" style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem', borderRadius: '15px', pointerEvents: 'none' }}>
                    <Tag size={10} style={{ marginRight: '0.25rem' }} /> {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Booking request interface & owner trust rating */}
        <div>
          {/* Owner details card */}
          <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--text-secondary)' }}>Listed by Lender</h3>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{
                width: '50px',
                height: '50px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold',
                fontSize: '1.2rem'
              }}>
                {item.ownerId?.name.charAt(0).toUpperCase()}
              </div>
              
              <div>
                <h4 style={{ fontSize: '1.1rem', marginBottom: '0.15rem' }}>{item.ownerId?.name}</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{item.ownerId?.college}</p>
              </div>
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'var(--surface-faint)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.75rem',
              marginTop: '1rem',
              border: '1px solid var(--border-faint)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Star size={18} color="var(--warning)" fill="var(--warning)" />
                <span style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>{item.ownerId?.trustScore || '5.0'}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Campus Trust Score</span>
              </div>
              
              <ShieldCheck size={20} style={{ color: 'var(--success)' }} />
            </div>
          </div>

          {/* Booking card */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Request Rental</h3>

            {bookingSuccess ? (
              <div style={{
                textAlign: 'center',
                padding: '2rem 1rem',
                color: 'var(--success)',
                background: 'rgba(16, 185, 129, 0.05)',
                border: '1px dashed var(--success)',
                borderRadius: 'var(--radius-sm)'
              }}>
                <ShieldCheck size={40} style={{ margin: '0 auto 1rem', display: 'block' }} />
                <p style={{ fontWeight: 'bold', fontSize: '1.1rem', marginBottom: '0.25rem' }}>Request Sent!</p>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Redirecting to chat portal...</p>
              </div>
            ) : (
              <form onSubmit={handleRequestBooking}>
                {bookingError && (
                  <div style={{
                    background: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid var(--error)',
                    color: 'var(--error-text)',
                    padding: '0.5rem',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.8rem',
                    marginBottom: '1rem',
                    textAlign: 'center'
                  }}>
                    {bookingError}
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <div style={{ position: 'relative' }}>
                    <Calendar size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                      type="date"
                      className="form-input"
                      style={{ paddingLeft: '2.5rem' }}
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <div style={{ position: 'relative' }}>
                    <Calendar size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                      type="date"
                      className="form-input"
                      style={{ paddingLeft: '2.5rem' }}
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div style={{
                  background: 'var(--surface-faint)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '1rem',
                  margin: '1.5rem 0',
                  border: '1px solid var(--border-faint)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                  fontSize: '0.9rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Security Deposit (Refundable)</span>
                    <span style={{ fontWeight: 'bold' }}>₹{item.deposit}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-faint)', paddingTop: '0.5rem', fontSize: '1rem' }}>
                    <span>Estimated Cost</span>
                    <span style={{ fontWeight: 'bold', color: 'var(--primary)' }}>₹{totalCost}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  disabled={requestLoading}
                >
                  {requestLoading ? 'Submitting Request...' : 'Send Rental Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ListingDetail;

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Search, MapPin, Star, ArrowRight, ShieldCheck, ShoppingBag, Send, MessageCircle, Heart } from 'lucide-react';
import { SkeletonCard } from '../components/SkeletonLoader';

const Dashboard = ({ onSelectTransaction, onSelectItem, triggerFetchRentals }) => {
  const { user, token, API_URL } = useAuth();
  const { unreadCounts } = useSocket() || { unreadCounts: {} };
  
  const [items, setItems] = useState([]);
  const [rentals, setRentals] = useState([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [loadingRentals, setLoadingRentals] = useState(true);
  
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [excludeMe, setExcludeMe] = useState(true);
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('campushare_searches') || '[]');
    } catch { return []; }
  });

  const categories = ['All', 'Electronics', 'Textbooks', 'Lab Equipment', 'Sports', 'Home Appliances'];

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      // Save to recent searches when user typed something non-empty
      if (search.trim() && search.trim().length > 2) {
        setRecentSearches(prev => {
          const filtered = prev.filter(s => s !== search.trim());
          const updated = [search.trim(), ...filtered].slice(0, 5);
          localStorage.setItem('campushare_searches', JSON.stringify(updated));
          return updated;
        });
      }
    }, 450);
    return () => clearTimeout(handler);
  }, [search]);

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem('campushare_searches');
  };

  // Fetch items
  useEffect(() => {
    const fetchItems = async () => {
      setLoadingItems(true);
      try {
        let url = `${API_URL}/items?category=${category}&excludeMe=${excludeMe}`;
        if (debouncedSearch) {
          url += `&search=${encodeURIComponent(debouncedSearch)}`;
        }
        
        const headers = {};
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }

        const res = await fetch(url, { headers });
        const data = await res.json();
        if (data.success) {
          setItems(data.data);
        }
      } catch (err) {
        console.error('Error fetching items:', err);
      } finally {
        setLoadingItems(false);
      }
    };

    fetchItems();
  }, [category, debouncedSearch, excludeMe, token, API_URL]);

  // Fetch rentals for active cycle sidebar
  useEffect(() => {
    const fetchRentals = async () => {
      if (!token) return;
      setLoadingRentals(true);
      try {
        const res = await fetch(`${API_URL}/rentals`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) {
          setRentals(data.data);
        }
      } catch (err) {
        console.error('Error fetching rentals:', err);
      } finally {
        setLoadingRentals(false);
      }
    };

    fetchRentals();
  }, [token, triggerFetchRentals, API_URL]);

  const handleToggleSave = async (itemId, e) => {
    e.stopPropagation();
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/items/${itemId}/save`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setItems(prev => prev.map(item => {
          if (item._id === itemId) {
            const savedBy = item.savedBy || [];
            const isSaved = savedBy.includes(user?._id);
            const updatedSavedBy = isSaved
              ? savedBy.filter(id => id !== user?._id)
              : [...savedBy, user?._id];
            return { ...item, savedBy: updatedSavedBy };
          }
          return item;
        }));
      }
    } catch (err) {
      console.error('Error toggling save:', err);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'requested':
        return <span className="badge badge-requested">Request Pending</span>;
      case 'approved':
        return <span className="badge badge-approved">Pickup Code Issued</span>;
      case 'active':
        return <span className="badge badge-active">Item In Use</span>;
      case 'return_pending':
        return <span className="badge badge-approved">Return Code Issued</span>;
      case 'completed':
        return <span className="badge badge-completed font-semibold">Completed</span>;
      case 'disputed':
        return <span className="badge badge-disputed">Disputed</span>;
      default:
        return <span className="badge">{status}</span>;
    }
  };

  return (
    <div className="app-container" style={{ paddingTop: '1.5rem', paddingBottom: '3rem' }}>
      <div className="dashboard-grid">
        
        {/* LEFT COLUMN: Search, Filters & Items Grid */}
        <div>
          {/* Search & Categories Bar */}
          <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                <input
                  type="text"
                  placeholder="Search books, cameras, calculators, lab coats..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                <input
                  type="checkbox"
                  checked={excludeMe}
                  onChange={(e) => setExcludeMe(e.target.checked)}
                  style={{ accentColor: 'var(--primary)' }}
                />
                Exclude My Listings
              </label>
            </div>

            {/* Recent Searches */}
            {recentSearches.length > 0 && !search && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>Recent:</span>
                {recentSearches.map(s => (
                  <button
                    key={s}
                    onClick={() => setSearch(s)}
                    style={{
                      padding: '3px 10px', borderRadius: '20px', fontSize: '0.78rem',
                      background: 'var(--bg-tertiary)',
                      border: '1px solid var(--glass-border)',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer', fontFamily: 'var(--font-body)',
                      transition: 'var(--transition)'
                    }}
                  >
                    {s}
                  </button>
                ))}
                <button
                  onClick={clearRecentSearches}
                  style={{ fontSize: '0.72rem', color: 'var(--text-muted)', background: 'transparent', border: 'none', cursor: 'pointer', marginLeft: 'auto' }}
                >
                  Clear
                </button>
              </div>
            )}

            {/* Categories scroll area */}
            <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`btn ${category === cat ? 'btn-primary' : 'btn-outline'}`}
                  style={{ padding: '0.4rem 1rem', fontSize: '0.85rem', borderRadius: '20px', flexShrink: 0 }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Available Campus Items</h2>

          {loadingItems ? (
            <div className="items-grid">
              <SkeletonCard /><SkeletonCard /><SkeletonCard />
            </div>
          ) : items.length === 0 ? (
            <div className="glass-panel" style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-secondary)' }}>
              <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>No items found</p>
              <p style={{ fontSize: '0.85rem' }}>Be the first to list a useful item for other students!</p>
            </div>
          ) : (
            <div className="items-grid">
              {items.map((item) => {
                const isSaved = item.savedBy && user && item.savedBy.includes(user._id);

                return (
                  <div key={item._id} className="glass-card" onClick={() => onSelectItem(item._id)} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
                    <div style={{ height: '160px', borderRadius: 'var(--radius-sm)', background: item.imageUrl ? `url(${item.imageUrl}) center/cover` : 'var(--placeholder-gradient)', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: '0.75rem', marginBottom: '1rem', border: '1px solid var(--border-faint)', position: 'relative' }}>
                      {!item.imageUrl && <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 'bold' }}>No Image uploaded</span>}
                      
                      {/* Heart Wishlist Button */}
                      {user && item.ownerId?._id !== user._id && (
                        <button
                          onClick={(e) => handleToggleSave(item._id, e)}
                          title={isSaved ? "Remove from wishlist" : "Save to wishlist"}
                          style={{
                            position: 'absolute',
                            top: '8px',
                            right: '8px',
                            padding: '6px',
                            borderRadius: '50%',
                            background: 'rgba(11, 15, 25, 0.75)',
                            backdropFilter: 'blur(4px)',
                            border: '1px solid rgba(255,255,255,0.1)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.2s'
                          }}
                        >
                          <Heart size={14} color={isSaved ? '#f43f5e' : '#94a3b8'} fill={isSaved ? '#f43f5e' : 'none'} />
                        </button>
                      )}

                      <span className="badge badge-available">₹{item.rentalRate.amount} / {item.rentalRate.period}</span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <h3 style={{ fontSize: '1.15rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', margin: 0 }}>{item.title}</h3>
                      {item.condition && (
                        <span style={{ fontSize: '0.65rem', fontWeight: 'bold', padding: '2px 6px', borderRadius: '4px', background: 'rgba(6, 182, 212, 0.15)', color: '#06b6d4', border: '1px solid rgba(6, 182, 212, 0.3)', whiteSpace: 'nowrap' }}>
                          {item.condition}
                        </span>
                      )}
                    </div>

                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', flex: 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{item.description}</p>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', borderTop: '1px solid var(--border-faint)', paddingTop: '0.75rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-secondary)' }}>
                        <MapPin size={14} style={{ color: 'var(--secondary)' }} />
                        <span>{item.location}</span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Star size={14} color="var(--warning)" fill="var(--warning)" />
                        <span style={{ fontWeight: 'bold' }}>{item.ownerId?.trustScore || '5.0'}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Active transactions sidebar */}
        <div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem' }} className="text-glow-primary">Active Share Cycles</h2>
          
          <div className="glass-panel" style={{ padding: '1.5rem', minHeight: '400px' }}>
            {loadingRentals ? (
              <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>Loading cycles...</p>
            ) : rentals.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>
                <ShoppingBag size={32} style={{ marginBottom: '1rem', color: 'var(--text-muted)' }} />
                <p style={{ fontSize: '0.9rem', marginBottom: '0.25rem' }}>No active rentals</p>
                <p style={{ fontSize: '0.75rem' }}>Rentals you request or items you list for rent will show up here.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {rentals.map((rental) => {
                  const isUserBorrowing = rental.borrowerId._id === user._id;
                  const partner = isUserBorrowing ? rental.lenderId : rental.borrowerId;
                  const unreadCount = unreadCounts[rental._id] || 0;

                  return (
                    <div
                      key={rental._id}
                      className="glass-card"
                      onClick={() => onSelectTransaction(rental._id)}
                      style={{
                        padding: '1rem',
                        cursor: 'pointer',
                        background: 'var(--surface-faint)',
                        borderLeft: isUserBorrowing ? '4px solid var(--primary)' : '4px solid var(--secondary)',
                        position: 'relative'
                      }}
                    >
                      {unreadCount > 0 && (
                        <span style={{
                          position: 'absolute',
                          top: '-6px',
                          right: '-6px',
                          minWidth: '20px',
                          height: '20px',
                          padding: '0 5px',
                          borderRadius: '10px',
                          background: 'var(--accent)',
                          boxShadow: '0 0 8px var(--accent)',
                          fontSize: '0.7rem',
                          fontWeight: 'bold',
                          color: 'white',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>{unreadCount > 9 ? '9+' : unreadCount}</span>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', color: isUserBorrowing ? 'var(--primary)' : 'var(--secondary)' }}>
                          {isUserBorrowing ? 'Borrowing' : 'Lending'}
                        </span>
                        {getStatusBadge(rental.status)}
                      </div>

                      <h4 style={{ fontSize: '1rem', marginBottom: '0.25rem' }}>{rental.itemId?.title}</h4>
                      
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        <span>Partner: {partner?.name}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Star size={12} color="var(--warning)" fill="var(--warning)" />
                          <span>{partner?.trustScore || '5.0'}</span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem', fontSize: '0.8rem', borderTop: '1px solid var(--border-faint)', paddingTop: '0.5rem' }}>
                        <span>Total: <strong>₹{rental.totalCost}</strong></span>
                        {unreadCount > 0 ? (
                          <span style={{ color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 'bold' }}>
                            <MessageCircle size={12} /> {unreadCount} new
                          </span>
                        ) : (
                          <span style={{ color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 'bold' }}>
                            Portal <ArrowRight size={12} />
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;

import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import { useSocket } from './context/SocketContext';
import { useTheme } from './context/ThemeContext';
import AuthPortal from './pages/AuthPortal';
import Dashboard from './pages/Dashboard';
import ListingDetail from './pages/ListingDetail';
import CreateListing from './pages/CreateListing';
import TransactionPortal from './pages/TransactionPortal';
import MyListings from './pages/MyListings';
import Profile from './pages/Profile';
import SavedItems from './pages/SavedItems';
import LoaderScreen from './components/LoaderScreen';
import { PlusCircle, LogOut, Share2, Star, Bell, X, Heart, Sun, Moon, UserCircle } from 'lucide-react';

function App() {
  const { user, loading, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { notifications, totalUnread, clearNotification, markTransactionRead } = useSocket() || {
    notifications: [], totalUnread: 0, clearNotification: () => {}, markTransactionRead: () => {}
  };
  
  // Custom router state engine
  const [currentPage, setCurrentPage] = useState('dashboard'); // dashboard, item-detail, create-listing, transaction, my-listings, profile
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [selectedTransactionId, setSelectedTransactionId] = useState(null);
  const [editItemId, setEditItemId] = useState(null);
  
  // State to force reload rentals in dashboard when listings change or transactions update
  const [triggerFetchRentals, setTriggerFetchRentals] = useState(0);

  const [showNotifications, setShowNotifications] = useState(false);

  const navigateToDashboard = () => {
    setSelectedItemId(null);
    setSelectedTransactionId(null);
    setEditItemId(null);
    setCurrentPage('dashboard');
    setTriggerFetchRentals(prev => prev + 1); // force update dashboard components
  };

  const navigateToMyListings = () => {
    setSelectedItemId(null);
    setSelectedTransactionId(null);
    setEditItemId(null);
    setCurrentPage('my-listings');
  };

  const navigateToSavedItems = () => {
    setSelectedItemId(null);
    setSelectedTransactionId(null);
    setEditItemId(null);
    setCurrentPage('saved-items');
  };

  const navigateToProfile = () => {
    setSelectedItemId(null);
    setSelectedTransactionId(null);
    setEditItemId(null);
    setCurrentPage('profile');
  };

  const handleSelectItem = (id) => {
    setSelectedItemId(id);
    setCurrentPage('item-detail');
  };

  const handleSelectTransaction = (id) => {
    setSelectedTransactionId(id);
    setCurrentPage('transaction');
  };

  const handleEditItem = (id) => {
    setEditItemId(id);
    setCurrentPage('create-listing');
  };

  const handleCreateListingClick = () => {
    setEditItemId(null);
    setCurrentPage('create-listing');
  };

  if (loading) {
    return <LoaderScreen message="Restoring your session..." />;
  }

  // If user is not authenticated, render the Auth portal
  if (!user) {
    return (
      <>
        <header className="navbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
            <div style={{
              background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
              padding: '0.4rem',
              borderRadius: '8px',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Share2 size={20} />
            </div>
            <h1 style={{ fontSize: '1.4rem' }} className="text-glow-primary">CampusShare</h1>
          </div>
        </header>
        <AuthPortal />
      </>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      
      {/* Header Navbar */}
      <header className="navbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '2.5rem' }}>
          <div onClick={navigateToDashboard} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
            <div style={{
              background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
              padding: '0.4rem',
              borderRadius: '8px',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Share2 size={20} />
            </div>
            <h1 style={{ fontSize: '1.4rem' }} className="text-glow-primary">CampusShare</h1>
          </div>

          {/* Navigation Links */}
          <nav style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
            {[
              { label: 'Browse', page: 'dashboard', action: navigateToDashboard },
              { label: 'Saved', page: 'saved-items', action: navigateToSavedItems },
              { label: 'My Listings', page: 'my-listings', action: navigateToMyListings },
            ].map(({ label, page, action }) => (
              <button
                key={page}
                onClick={action}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: currentPage === page ? 'var(--primary)' : 'var(--text-secondary)',
                  fontWeight: currentPage === page ? '700' : '500',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-heading)',
                  fontSize: '0.95rem',
                  borderBottom: currentPage === page ? '2px solid var(--primary)' : '2px solid transparent',
                  paddingBottom: '6px',
                  transition: 'var(--transition)'
                }}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          {/* Theme Toggle */}
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle light/dark theme"
          >
            <span className="toggle-thumb">
              {theme === 'dark'
                ? <Moon size={11} color="white" />
                : <Sun size={11} color="white" />
              }
            </span>
          </button>

          {/* Notification Bell */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="btn btn-outline"
              style={{ padding: '0.5rem', borderRadius: '50%', border: 'none', position: 'relative', background: showNotifications ? 'var(--bg-tertiary)' : 'transparent' }}
            >
              <Bell size={20} style={{ color: 'var(--text-secondary)' }} />
              {totalUnread > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '-2px',
                  right: '-2px',
                  minWidth: '16px',
                  height: '16px',
                  padding: '0 4px',
                  borderRadius: '8px',
                  background: 'var(--accent)',
                  boxShadow: '0 0 8px var(--accent)',
                  fontSize: '0.65rem',
                  fontWeight: 'bold',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>{totalUnread > 9 ? '9+' : totalUnread}</span>
              )}
            </button>

            {showNotifications && (
              <div className="glass-panel" style={{
                position: 'absolute',
                top: '50px',
                right: '0',
                width: '320px',
                maxHeight: '350px',
                overflowY: 'auto',
                padding: '1rem',
                zIndex: 1000,
                border: '1px solid var(--glass-border)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', borderBottom: '1px solid var(--border-faint)', paddingBottom: '0.5rem' }}>
                  <h4 style={{ fontSize: '0.95rem' }}>Notifications</h4>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{totalUnread} Unread</span>
                </div>

                {notifications.length === 0 ? (
                  <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', padding: '1.5rem 0' }}>
                    No new alerts
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {notifications.map((n) => (
                      <div
                        key={n._id}
                        onClick={() => {
                          markTransactionRead(n.transactionId);
                          setShowNotifications(false);
                          handleSelectTransaction(n.transactionId);
                        }}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: '0.5rem',
                          background: n.isRead ? 'var(--surface-faint)' : 'rgba(139, 92, 246, 0.08)',
                          border: n.isRead ? '1px solid var(--border-faint)' : '1px solid rgba(139, 92, 246, 0.25)',
                          borderRadius: 'var(--radius-sm)',
                          padding: '0.5rem 0.75rem',
                          fontSize: '0.8rem',
                          cursor: 'pointer'
                        }}>
                        <div style={{ flex: 1 }}>
                          <p style={{ color: 'var(--text-primary)' }}>{n.message}</p>
                          <p style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginTop: '0.15rem' }}>
                            {new Date(n.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <button
                          onClick={(e) => { e.stopPropagation(); clearNotification(n._id); }}
                          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', height: 'fit-content' }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>


          <button
            onClick={handleCreateListingClick}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', padding: '0.5rem 1rem', fontSize: '0.9rem' }}
          >
            <PlusCircle size={16} /> List Item
          </button>

          {/* User Details — click to open Profile */}
          <div
            onClick={navigateToProfile}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              borderLeft: '1px solid var(--glass-border)', paddingLeft: '1.25rem',
              cursor: 'pointer', borderRadius: 'var(--radius-sm)', padding: '0.4rem 0.75rem',
              transition: 'var(--transition)',
              background: currentPage === 'profile' ? 'var(--bg-tertiary)' : 'transparent',
            }}
            title="View / edit your profile"
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', fontSize: '0.8rem' }}>
              <span style={{ fontWeight: 'bold', color: currentPage === 'profile' ? 'var(--primary)' : 'var(--text-primary)' }}>{user.name}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.15rem', color: 'var(--warning)', fontSize: '0.75rem' }}>
                <Star size={10} color="var(--warning)" fill="var(--warning)" />
                <span>{user.trustScore || '5.0'} score</span>
              </div>
            </div>
            <div style={{
              width: '34px', height: '34px', borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
              boxShadow: currentPage === 'profile' ? '0 0 12px var(--primary-glow)' : 'none'
            }}>
              <UserCircle size={18} color="white" />
            </div>
          </div>
            
          <button
            onClick={logout}
            className="btn btn-outline"
            style={{ padding: '0.5rem', borderRadius: '50%', border: 'none' }}
            title="Logout"
          >
            <LogOut size={16} style={{ color: 'var(--accent)' }} />
          </button>
        </div>
      </header>

      {/* Main Pages Container */}
      <main style={{ flex: 1, padding: '2rem 0' }}>
        
        {currentPage === 'dashboard' && (
          <Dashboard
            onSelectTransaction={handleSelectTransaction}
            onSelectItem={handleSelectItem}
            triggerFetchRentals={triggerFetchRentals}
          />
        )}

        {currentPage === 'item-detail' && (
          <ListingDetail
            itemId={selectedItemId}
            onBack={navigateToDashboard}
            onSelectTransaction={handleSelectTransaction}
          />
        )}

        {currentPage === 'create-listing' && (
          <CreateListing
            editItemId={editItemId}
            onBack={navigateToMyListings}
            onListingCreated={navigateToMyListings}
          />
        )}

        {currentPage === 'transaction' && (
          <TransactionPortal
            transactionId={selectedTransactionId}
            onBack={navigateToDashboard}
            onStatusUpdated={() => setTriggerFetchRentals(prev => prev + 1)}
          />
        )}

        {currentPage === 'saved-items' && (
          <SavedItems onSelectItem={handleSelectItem} />
        )}

        {currentPage === 'my-listings' && (
          <MyListings
            onBack={navigateToDashboard}
            onSelectItem={handleSelectItem}
            onEditItem={handleEditItem}
            onCreateNewListing={handleCreateListingClick}
          />
        )}

        {currentPage === 'profile' && (
          <Profile onBack={navigateToDashboard} />
        )}

      </main>

      {/* Footer */}
      <footer style={{
        textAlign: 'center',
        padding: '1.5rem',
        borderTop: '1px solid var(--glass-border)',
        fontSize: '0.8rem',
        color: 'var(--text-muted)',
        background: 'var(--bg-secondary)'
      }}>
        © 2026 CampusShare - Trust-based localized student peer network. Built for live-world scale.
      </footer>
    </div>
  );
}

export default App;

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { ArrowLeft, Send, ShieldCheck, QrCode, MessageSquare, Clipboard, Star, Clock } from 'lucide-react';
import QRScannerModal from '../components/QRScannerModal';

const TransactionPortal = ({ transactionId, onBack, onStatusUpdated }) => {
  const { user, token, API_URL } = useAuth();
  const { socket, markTransactionRead } = useSocket();

  const [rental, setRental] = useState(null);
  const [messages, setMessages] = useState([]);
  const [typedMessage, setTypedMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Handshake states
  const [pinCode, setPinCode] = useState('');
  const [handshakeNotes, setHandshakeNotes] = useState('');
  const [handshakeSuccess, setHandshakeSuccess] = useState('');
  const [handshakeError, setHandshakeError] = useState('');

  // QR states: the data URL for "my code, shown to the other person", and
  // whether the camera scanner modal is currently open (for verifying theirs)
  const [myQrDataUrl, setMyQrDataUrl] = useState('');
  const [qrLoading, setQrLoading] = useState(false);
  const [showScanner, setShowScanner] = useState(false);

  // Review states
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const messagesEndRef = useRef(null);

  // Opening this transaction means the user has seen it — clear its unread badge
  useEffect(() => {
    if (transactionId && markTransactionRead) {
      markTransactionRead(transactionId);
    }
  }, [transactionId]);

  // Load transaction details
  useEffect(() => {
    const fetchTransaction = async () => {
      try {
        const res = await fetch(`${API_URL}/rentals/${transactionId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await res.json();
        if (data.success) {
          setRental(data.data);
        }
      } catch (err) {
        console.error('Error loading transaction details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchTransaction();
  }, [transactionId, API_URL, token]);

  // Load Messages from API
  useEffect(() => {
    if (!rental) return;
    const fetchMessages = async () => {
      try {
        const res = await fetch(`${API_URL}/rentals/${transactionId}/messages`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) {
          setMessages(data.data);
        }
      } catch (err) {
        console.error('Error fetching chat history:', err);
      }
    };
    fetchMessages();
  }, [rental, transactionId, API_URL, token]);

  // Socket room connection
  useEffect(() => {
    if (!socket || !rental) return;

    // Join room
    socket.emit('join_transaction', transactionId);

    // Listen for messages
    socket.on('receive_message', (msg) => {
      if (msg.transactionId === transactionId) {
        setMessages((prev) => [...prev, msg]);
      }
    });

    // Listen for status changes
    socket.on('status_updated', (data) => {
      if (data.transactionId === transactionId) {
        // Reload rental details
        reloadRentalData();
        if (onStatusUpdated) onStatusUpdated();
      }
    });

    return () => {
      socket.off('receive_message');
      socket.off('status_updated');
    };
  }, [socket, rental, transactionId]);

  // Auto scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const reloadRentalData = async () => {
    try {
      const res = await fetch(`${API_URL}/rentals/${transactionId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setRental(data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!typedMessage.trim() || !socket || !rental) return;

    const payload = {
      transactionId,
      senderId: user._id,
      message: typedMessage.trim()
    };

    socket.emit('send_message', payload);
    setTypedMessage('');
  };

  // State Transition Handlers
  const handleApprove = async () => {
    await updateStatus('approved');
  };

  const handleReject = async () => {
    await updateStatus('cancelled');
  };

  const handleRequestReturn = async () => {
    await updateStatus('return_pending');
  };

  const submitPINCode = async (e) => {
    e.preventDefault();
    setHandshakeError('');
    setHandshakeSuccess('');

    const targetStatus = rental.status === 'approved' ? 'active' : 'completed';

    try {
      const res = await fetch(`${API_URL}/rentals/${transactionId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          status: targetStatus,
          code: pinCode,
          notes: handshakeNotes
        })
      });
      const data = await res.json();

      if (data.success) {
        setRental(data.data);
        setPinCode('');
        setHandshakeNotes('');
        setHandshakeSuccess(`Handshake verification successful! Cycle status transitioned to: ${targetStatus.toUpperCase()}`);
        
        // Notify socket
        if (socket) {
          socket.emit('rental_status_changed', {
            transactionId,
            status: targetStatus,
            lenderId: rental.lenderId._id,
            borrowerId: rental.borrowerId._id
          });
        }
        if (onStatusUpdated) onStatusUpdated();
      } else {
        setHandshakeError(data.message || 'Verification failed. Please check the PIN.');
      }
    } catch (err) {
      setHandshakeError('Server verification request failed.');
    }
  };

  // Fetch the real QR code image (encodes transactionId + type + code) for
  // whichever handshake stage is currently relevant to the person viewing this
  const fetchMyQR = async (type) => {
    setQrLoading(true);
    try {
      const res = await fetch(`${API_URL}/rentals/${transactionId}/qr?type=${type}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setMyQrDataUrl(data.data.qrDataUrl);
      }
    } catch (err) {
      console.error('Error fetching QR code:', err);
    } finally {
      setQrLoading(false);
    }
  };

  // Auto-load the relevant QR whenever the rental reaches a stage where the
  // current user is the one who should be *showing* a code (not verifying one)
  useEffect(() => {
    if (!rental) return;
    const amLender = rental.lenderId._id.toString() === user._id.toString();

    const showsPickupQR = rental.status === 'approved' && !amLender;
    const showsReturnQR = rental.status === 'return_pending' && !amLender;

    if (showsPickupQR) fetchMyQR('pickup');
    else if (showsReturnQR) fetchMyQR('return');
    else setMyQrDataUrl('');
  }, [rental?.status, rental?._id]);

  // Called once the camera scanner successfully decodes and validates a code
  const handleQRScanned = (code) => {
    setShowScanner(false);
    setPinCode(code);
    setHandshakeSuccess('QR code verified. Press "Verify Handshake PIN" below to confirm.');
  };

  const updateStatus = async (status) => {
    setError('');
    try {
      const res = await fetch(`${API_URL}/rentals/${transactionId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      const data = await res.json();

      if (data.success) {
        setRental(data.data);
        
        // Emit Socket event to sync states instantly across lender & borrower screens
        if (socket) {
          socket.emit('rental_status_changed', {
            transactionId,
            status,
            lenderId: rental.lenderId._id,
            borrowerId: rental.borrowerId._id
          });
        }
        if (onStatusUpdated) onStatusUpdated();
      } else {
        setError(data.message || 'Action failed');
      }
    } catch (err) {
      setError('Connection to server failed');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const isLender = rental.lenderId._id.toString() === user._id.toString();
    const revieweeRole = isLender ? 'borrower' : 'lender';

    try {
      const res = await fetch(`${API_URL}/rentals/${transactionId}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          rating,
          reviewText,
          revieweeRole
        })
      });
      const data = await res.json();

      if (data.success) {
        setReviewSubmitted(true);
        reloadRentalData();
      } else {
        setError(data.message || 'Failed to submit review');
      }
    } catch (err) {
      setError('Server connection error. Review not saved.');
    }
  };

  if (loading) {
    return (
      <div className="app-container" style={{ padding: '3rem 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
        Loading Transaction Portal...
      </div>
    );
  }

  if (!rental) {
    return (
      <div className="app-container" style={{ padding: '3rem 0', textAlign: 'center' }}>
        <p style={{ color: 'var(--error)', marginBottom: '1rem' }}>Transaction not found</p>
        <button onClick={onBack} className="btn btn-outline">Go Back</button>
      </div>
    );
  }

  const isLender = rental.lenderId._id.toString() === user._id.toString();
  const partner = isLender ? rental.borrowerId : rental.lenderId;

  // Active step in the visual stepper
  const getStepNumber = (status) => {
    switch (status) {
      case 'requested': return 1;
      case 'approved': return 2;
      case 'active': return 3;
      case 'return_pending': return 4;
      case 'completed': return 5;
      default: return 1;
    }
  };

  const currentStep = getStepNumber(rental.status);

  return (
    <div className="app-container" style={{ paddingBottom: '3rem' }}>
      <button onClick={onBack} className="btn btn-outline" style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
        <ArrowLeft size={16} /> Back to Dashboard
      </button>

      {/* Stepper Header */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', marginBottom: '0.25rem' }}>
              Cycle Portal: {rental.itemId?.title}
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Transaction ID: {rental._id} | Total Cost: <strong>₹{rental.totalCost}</strong> | Deposit: <strong>₹{rental.depositPaid}</strong>
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Status:</span>
            <span className="badge badge-available" style={{
              background: rental.status === 'completed' ? 'rgba(16,185,129,0.15)' : 'rgba(139,92,246,0.15)',
              color: rental.status === 'completed' ? 'var(--success)' : 'var(--primary)',
              borderColor: rental.status === 'completed' ? 'var(--success)' : 'var(--primary)'
            }}>
              {rental.status.replace('_', ' ').toUpperCase()}
            </span>
          </div>
        </div>

        {/* Visual Stepper */}
        <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', overflowX: 'auto', paddingBottom: '0.5rem' }}>
          <div style={{ position: 'absolute', top: '15px', left: '5%', right: '5%', height: '2px', background: 'var(--bg-tertiary)', zIndex: 0 }}></div>
          <div style={{ position: 'absolute', top: '15px', left: '5%', width: `${(currentStep - 1) * 22.5}%`, height: '2px', background: 'var(--primary)', zIndex: 0, transition: 'var(--transition)' }}></div>

          {['Request', 'Approved', 'Pickup Handshake', 'Active Use', 'Return Handshake'].map((step, idx) => {
            const stepNum = idx + 1;
            const isCompleted = stepNum < currentStep;
            const isActive = stepNum === currentStep;

            return (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 1, minWidth: '80px', flex: 1 }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: isCompleted ? 'var(--primary)' : isActive ? 'var(--bg-secondary)' : 'var(--bg-tertiary)',
                  border: isActive ? '2px solid var(--primary)' : '2px solid transparent',
                  color: isCompleted ? 'white' : isActive ? 'var(--primary)' : 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 'bold',
                  fontSize: '0.85rem',
                  marginBottom: '0.5rem',
                  boxShadow: isActive ? 'var(--shadow-glow)' : 'none'
                }}>
                  {stepNum}
                </div>
                <span style={{ fontSize: '0.75rem', fontWeight: isActive ? 'bold' : 'normal', color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)', textAlign: 'center' }}>
                  {step}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="dashboard-grid">
        
        {/* LEFT COLUMN: Actions & Verification */}
        <div>
          <div className="glass-panel" style={{ padding: '2rem', minHeight: '350px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <h2 style={{ fontSize: '1.4rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={24} style={{ color: 'var(--secondary)' }} /> Verification Handshake Control
            </h2>

            {error && <div style={{ color: 'var(--error)', background: 'rgba(239,68,68,0.1)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem', border: '1px solid var(--error)', fontSize: '0.85rem' }}>{error}</div>}
            {handshakeError && <div style={{ color: 'var(--error)', background: 'rgba(239,68,68,0.1)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem', border: '1px solid var(--error)', fontSize: '0.85rem' }}>{handshakeError}</div>}
            {handshakeSuccess && <div style={{ color: 'var(--success)', background: 'rgba(16,185,129,0.1)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem', border: '1px solid var(--success)', fontSize: '0.85rem' }}>{handshakeSuccess}</div>}

            {/* Lifecycle State rendering */}
            
            {/* 1. REQUESTED */}
            {rental.status === 'requested' && (
              <div style={{ textAlign: 'center', padding: '1rem' }}>
                {isLender ? (
                  <div>
                    <p style={{ marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>
                      <strong>{rental.borrowerId?.name}</strong> has requested to rent your item from <strong>{new Date(rental.startDate).toLocaleDateString()}</strong> to <strong>{new Date(rental.endDate).toLocaleDateString()}</strong>.
                    </p>
                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                      <button onClick={handleApprove} className="btn btn-primary">Approve Request</button>
                      <button onClick={handleReject} className="btn btn-outline btn-danger">Reject</button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <Clock size={48} style={{ color: 'var(--warning)', margin: '0 auto 1rem', display: 'block' }} />
                    <p style={{ fontWeight: 'bold', fontSize: '1.1rem', marginBottom: '0.5rem' }}>Waiting for Lender Approval</p>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      The owner ({rental.lenderId?.name}) needs to review and approve your rental request. You can use the chat panel to negotiate pickup coordinates.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* 2. APPROVED / PICKUP_PENDING */}
            {rental.status === 'approved' && (
              <div>
                {isLender ? (
                  <div>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
                      Request approved! Once you meet the borrower, scan their pickup QR code or enter their 6-digit PIN below to transfer item ownership and start the active cycle.
                    </p>

                    <form onSubmit={submitPINCode} className="glass-panel" style={{ padding: '1.5rem', background: 'var(--bg-secondary)' }}>
                      <div className="form-group">
                        <label className="form-label">Enter Borrower's Pickup PIN</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g. 748293"
                          value={pinCode}
                          onChange={(e) => setPinCode(e.target.value)}
                          maxLength={6}
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Handover Quality Notes (Optional)</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g. Minor scratches, lens cap included"
                          value={handshakeNotes}
                          onChange={(e) => setHandshakeNotes(e.target.value)}
                        />
                      </div>

                      <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                        <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                          Verify Handshake PIN
                        </button>
                        <button type="button" onClick={() => setShowScanner(true)} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <QrCode size={16} /> Scan QR
                        </button>
                      </div>
                    </form>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
                      Your booking is approved! Meet the lender to collect the item. Display this QR code or provide the PIN so they can verify and release the item.
                    </p>

                    <div className="handshake-box">
                      <h3 style={{ color: 'var(--primary)', fontSize: '1.5rem', fontWeight: 'bold' }}>{rental.pickupVerificationCode}</h3>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0.25rem 0 1rem' }}>SECURE PICKUP HANDSHAKE PIN</p>
                      
                      <div className="qr-box">
                        {qrLoading ? (
                          <div style={{ width: '150px', height: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                            Generating...
                          </div>
                        ) : myQrDataUrl ? (
                          <img src={myQrDataUrl} alt="Pickup handshake QR code" style={{ width: '150px', height: '150px', borderRadius: 'var(--radius-sm)' }} />
                        ) : (
                          <div style={{ width: '150px', height: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                            QR unavailable
                          </div>
                        )}
                      </div>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Show to Lender</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 3. ACTIVE */}
            {rental.status === 'active' && (
              <div style={{ textAlign: 'center', padding: '1rem' }}>
                {isLender ? (
                  <div>
                    <ShieldCheck size={48} style={{ color: 'var(--success)', margin: '0 auto 1rem', display: 'block' }} />
                    <p style={{ fontWeight: 'bold', fontSize: '1.1rem', marginBottom: '0.5rem' }}>Active Rental Cycle</p>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      The borrower ({rental.borrowerId?.name}) currently has your item. When they return it, they will request the return handshake.
                    </p>
                  </div>
                ) : (
                  <div>
                    <ShieldCheck size={48} style={{ color: 'var(--success)', margin: '0 auto 1rem', display: 'block' }} />
                    <p style={{ fontWeight: 'bold', fontSize: '1.1rem', marginBottom: '0.5rem' }}>Active Rental Cycle</p>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                      You have custody of this item. Please use it responsibly. Once you are ready to return the item to the lender, initiate the return handshake.
                    </p>
                    <button onClick={handleRequestReturn} className="btn btn-primary">
                      Initiate Return Handshake
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 4. RETURN_PENDING */}
            {rental.status === 'return_pending' && (
              <div>
                {isLender ? (
                  <div>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
                      The borrower has requested to return the item. Meet them, verify that the item is in good condition, and enter their Return PIN or scan their return QR code to complete the cycle and refund their deposit.
                    </p>

                    <form onSubmit={submitPINCode} className="glass-panel" style={{ padding: '1.5rem', background: 'var(--bg-secondary)' }}>
                      <div className="form-group">
                        <label className="form-label">Enter Borrower's Return PIN</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g. 192834"
                          value={pinCode}
                          onChange={(e) => setPinCode(e.target.value)}
                          maxLength={6}
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Return Quality Notes (Optional)</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g. Returned safely, minor dust cleaned"
                          value={handshakeNotes}
                          onChange={(e) => setHandshakeNotes(e.target.value)}
                        />
                      </div>

                      <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                        <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                          Verify Return Handshake
                        </button>
                        <button type="button" onClick={() => setShowScanner(true)} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <QrCode size={16} /> Scan QR
                        </button>
                      </div>
                    </form>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
                      Return handshake initiated! Hand over the item to the lender, and present this Return PIN or QR code so they can verify receipt and trigger your deposit refund.
                    </p>

                    <div className="handshake-box">
                      <h3 style={{ color: 'var(--secondary)', fontSize: '1.5rem', fontWeight: 'bold' }}>{rental.returnVerificationCode}</h3>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0.25rem 0 1rem' }}>SECURE RETURN HANDSHAKE PIN</p>
                      
                      <div className="qr-box">
                        {qrLoading ? (
                          <div style={{ width: '150px', height: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                            Generating...
                          </div>
                        ) : myQrDataUrl ? (
                          <img src={myQrDataUrl} alt="Return handshake QR code" style={{ width: '150px', height: '150px', borderRadius: 'var(--radius-sm)' }} />
                        ) : (
                          <div style={{ width: '150px', height: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                            QR unavailable
                          </div>
                        )}
                      </div>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Show to Lender</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 5. COMPLETED & REVIEWS */}
            {rental.status === 'completed' && (
              <div style={{ padding: '0.5rem' }}>
                <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                  <ShieldCheck size={48} style={{ color: 'var(--success)', margin: '0 auto 0.5rem', display: 'block' }} />
                  <p style={{ fontWeight: 'bold', fontSize: '1.2rem', marginBottom: '0.25rem' }}>Share Cycle Completed!</p>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>The item was returned successfully and security deposit refunded.</p>
                </div>

                {/* Render Review Prompt */}
                {((isLender && rental.reviewLeftForBorrower) || (!isLender && rental.reviewLeftForLender)) ? (
                  <div style={{
                    textAlign: 'center',
                    padding: '1.5rem',
                    background: 'var(--surface-faint)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-faint)',
                    fontSize: '0.9rem',
                    color: 'var(--text-secondary)'
                  }}>
                    Thank you! Your rating review has been processed. Your peer trust rating has been updated.
                  </div>
                ) : reviewSubmitted ? (
                  <div style={{
                    textAlign: 'center',
                    padding: '1.5rem',
                    background: 'rgba(16,185,129,0.05)',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--success)',
                    fontSize: '0.9rem'
                  }}>
                    Review submitted successfully!
                  </div>
                ) : (
                  <form onSubmit={handleReviewSubmit} className="glass-panel" style={{ padding: '1.5rem', background: 'var(--bg-secondary)' }}>
                    <h4 style={{ fontSize: '1.1rem', marginBottom: '1rem', textAlign: 'center' }}>Rate your partner ({partner?.name})</h4>
                    
                    <div className="form-group" style={{ textAlign: 'center' }}>
                      <label className="form-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Trust Score Rating</label>
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={28}
                            onClick={() => setRating(star)}
                            color="var(--warning)"
                            fill={star <= rating ? 'var(--warning)' : 'none'}
                            style={{
                              cursor: 'pointer',
                              transition: 'var(--transition)'
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Review Comment</label>
                      <textarea
                        className="form-input"
                        placeholder="Write a brief review about item maintenance, transaction speed, or communication..."
                        value={reviewText}
                        onChange={(e) => setReviewText(e.target.value)}
                        style={{ minHeight: '60px', fontSize: '0.85rem' }}
                      />
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                      Submit Feedback Rating
                    </button>
                  </form>
                )}
              </div>
            )}
            
            {/* CANCELLED */}
            {rental.status === 'cancelled' && (
              <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                <Clock size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem', display: 'block' }} />
                <p style={{ fontWeight: 'bold', fontSize: '1.1rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Transaction Cancelled</p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>This request has been rejected or cancelled.</p>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Chat Panel */}
        <div>
          <h2 style={{ fontSize: '1.4rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <MessageSquare size={20} style={{ color: 'var(--primary)' }} /> Peer Discussion
          </h2>

          <div className="chat-container">
            <div className="chat-messages">
              {messages.length === 0 ? (
                <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', padding: '1rem' }}>
                  <MessageSquare size={24} style={{ margin: '0 auto 0.5rem', display: 'block' }} />
                  No messages yet. Agree on meetup location, timing, and security checks.
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isMsgSenderMe = msg.senderId?._id === user._id || msg.senderId === user._id;
                  return (
                    <div
                      key={idx}
                      className={`chat-bubble ${isMsgSenderMe ? 'sent' : 'received'}`}
                    >
                      <div style={{ fontSize: '0.7rem', opacity: 0.8, fontWeight: 'bold', marginBottom: '0.2rem' }}>
                        {isMsgSenderMe ? 'You' : msg.senderId?.name}
                      </div>
                      <div>{msg.message}</div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="chat-input-area">
              <input
                type="text"
                className="form-input"
                style={{ padding: '0.5rem 0.75rem', fontSize: '0.875rem' }}
                placeholder="Type your message..."
                value={typedMessage}
                onChange={(e) => setTypedMessage(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem 1rem' }}>
                <Send size={16} />
              </button>
            </form>
          </div>
        </div>

      </div>

      {showScanner && (
        <QRScannerModal
          expectedTransactionId={rental._id}
          expectedType={rental.status === 'approved' ? 'pickup' : 'return'}
          onScan={handleQRScanned}
          onClose={() => setShowScanner(false)}
        />
      )}
    </div>
  );
};

export default TransactionPortal;

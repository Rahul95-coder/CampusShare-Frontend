import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Sparkles, MapPin, DollarSign, Image, Clipboard, Tag, AlertCircle } from 'lucide-react';
import LoaderScreen from '../components/LoaderScreen';

const CreateListing = ({ editItemId, onBack, onListingCreated }) => {
  const { token, API_URL } = useAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Electronics');
  const [condition, setCondition] = useState('Good');
  const [imageUrl, setImageUrl] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [rentalAmount, setRentalAmount] = useState('');
  const [rentalPeriod, setRentalPeriod] = useState('daily');
  const [deposit, setDeposit] = useState('');
  const [location, setLocation] = useState('');
  const [tags, setTags] = useState('');
  const [status, setStatus] = useState('available');

  const [initialLoading, setInitialLoading] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // AI Suggestion State
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [aiMessage, setAiMessage] = useState('');

  // Categories & Conditions list
  const categories = ['Electronics', 'Textbooks', 'Lab Equipment', 'Sports', 'Home Appliances', 'Other'];
  const conditions = ['Like New', 'Good', 'Fair', 'Worn'];

  // Fetch item details if in Edit Mode
  useEffect(() => {
    if (!editItemId) return;

    const fetchItemDetails = async () => {
      setInitialLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/items/${editItemId}`);
        const data = await res.json();
        
        if (data.success) {
          const item = data.data;
          setTitle(item.title);
          setDescription(item.description);
          setCategory(item.category);
          setCondition(item.condition || 'Good');
          setImageUrl(item.imageUrl || '');
          setOriginalPrice(item.originalPrice.toString());
          setRentalAmount(item.rentalRate.amount.toString());
          setRentalPeriod(item.rentalRate.period || 'daily');
          setDeposit(item.deposit.toString());
          setLocation(item.location);
          setStatus(item.status || 'available');
          
          if (item.tags && item.tags.length > 0) {
            setTags(item.tags.join(', '));
          }
        } else {
          setError('Failed to fetch listing details');
        }
      } catch (err) {
        setError('Error connecting to server');
      } finally {
        setInitialLoading(false);
      }
    };

    fetchItemDetails();
  }, [editItemId, API_URL]);

  const handleAISuggest = async () => {
    setError('');
    setAiMessage('');
    
    if (!title || !originalPrice) {
      setError('Please provide at least a title and original retail price for the AI to analyze.');
      return;
    }

    setAiLoading(true);
    try {
      const res = await fetch(`${API_URL}/ai/suggest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title,
          description,
          originalPrice
        })
      });
      const data = await res.json();
      
      if (data.success) {
        setAiSuggestions(data.data);
        if (data.source === 'local-demo-engine') {
          setAiMessage('Running in demo mode. Set GEMINI_API_KEY to activate live Gemini AI.');
        } else {
          setAiMessage('Gemini AI analysis complete!');
        }
      } else {
        setError(data.message || 'Failed to get AI suggestions');
      }
    } catch (err) {
      setError('Connection to AI assistant failed');
    } finally {
      setAiLoading(false);
    }
  };

  const applyAISuggestions = () => {
    if (!aiSuggestions) return;

    setTitle(aiSuggestions.optimizedTitle || title);
    setDescription(aiSuggestions.optimizedDescription || description);
    setCategory(aiSuggestions.category || category);
    setRentalAmount(aiSuggestions.suggestedRentalRate.toString());
    setDeposit(aiSuggestions.suggestedDeposit.toString());
    
    if (aiSuggestions.suggestedTags) {
      setTags(aiSuggestions.suggestedTags.join(', '));
    }
    
    setAiSuggestions(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!title || !description || !category || !originalPrice || !rentalAmount || !deposit || !location) {
      setError('Please fill in all required fields');
      setLoading(false);
      return;
    }

    // Process tags
    const tagArray = tags
      ? tags.split(',').map(tag => tag.trim().toLowerCase()).filter(tag => tag.length > 0)
      : [];

    const payload = {
      title,
      description,
      category,
      condition,
      imageUrl,
      originalPrice: Number(originalPrice),
      rentalRate: {
        amount: Number(rentalAmount),
        period: rentalPeriod
      },
      deposit: Number(deposit),
      location,
      tags: tagArray,
      status: editItemId ? status : 'available'
    };

    try {
      const url = editItemId ? `${API_URL}/items/${editItemId}` : `${API_URL}/items`;
      const method = editItemId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      
      const data = await res.json();

      if (data.success) {
        onListingCreated();
      } else {
        setError(data.message || `Error ${editItemId ? 'updating' : 'creating'} listing`);
      }
    } catch (err) {
      setError('Server communication failed');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return <LoaderScreen message="Loading listing details..." />;
  }

  return (
    <div className="app-container" style={{ paddingBottom: '3rem' }}>
      <button onClick={onBack} className="btn btn-outline" style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
        <ArrowLeft size={16} /> Back
      </button>

      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }} className="text-glow-primary">
          {editItemId ? 'Edit Listing Details' : 'List an Item for Rent'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
          {editItemId ? 'Update listings parameters to keep your inventory accurate.' : 'Provide information to share your items with other verified university students.'}
        </p>

        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid var(--error)',
            color: 'var(--error-text)',
            padding: '0.75rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.85rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {/* AI Suggestions Box */}
        {aiSuggestions && (
          <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem', border: '1px solid var(--primary)', background: 'rgba(139, 92, 246, 0.05)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--primary)' }}>
              <Sparkles size={20} />
              <h3 style={{ fontSize: '1.2rem', margin: 0 }}>Smart AI Suggestion</h3>
            </div>
            
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              We analyzed your listing request and suggest the following details to maximize your campus trust score and listing visibility:
            </p>

            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
              <tbody>
                <tr style={{ borderBottom: '1px solid var(--border-faint)' }}>
                  <td style={{ padding: '0.5rem 0', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Optimized Title</td>
                  <td style={{ padding: '0.5rem 0' }}>{aiSuggestions.optimizedTitle}</td>
                </tr>
                <tr style={{ borderBottom: '1px solid var(--border-faint)' }}>
                  <td style={{ padding: '0.5rem 0', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Category</td>
                  <td style={{ padding: '0.5rem 0' }}>{aiSuggestions.category}</td>
                </tr>
                <tr style={{ borderBottom: '1px solid var(--border-faint)' }}>
                  <td style={{ padding: '0.5rem 0', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Recommended Rate</td>
                  <td style={{ padding: '0.5rem 0' }}>₹{aiSuggestions.suggestedRentalRate} / day</td>
                </tr>
                <tr style={{ borderBottom: '1px solid var(--border-faint)' }}>
                  <td style={{ padding: '0.5rem 0', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Recommended Deposit</td>
                  <td style={{ padding: '0.5rem 0' }}>₹{aiSuggestions.suggestedDeposit}</td>
                </tr>
                <tr>
                  <td style={{ padding: '0.5rem 0', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Suggested Tags</td>
                  <td style={{ padding: '0.5rem 0' }}>{aiSuggestions.suggestedTags?.join(', ')}</td>
                </tr>
              </tbody>
            </table>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button onClick={applyAISuggestions} className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                Apply Suggestions
              </button>
              <button onClick={() => setAiSuggestions(null)} className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                Dismiss
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="glass-panel" style={{ padding: '2rem' }}>
          
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: '1.25rem' }}>
            <div className="form-group" style={{ flex: 1, minWidth: '250px', marginBottom: 0 }}>
              <label className="form-label">Item Title *</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Canon DSLR Camera 700D"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleAISuggest}
              disabled={aiLoading}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', height: '43px' }}
            >
              <Sparkles size={16} />
              {aiLoading ? 'Analyzing...' : 'AI Suggest details'}
            </button>
          </div>
          {aiMessage && <p style={{ fontSize: '0.75rem', color: 'var(--secondary)', marginTop: '0.25rem', marginBottom: '1rem' }}>{aiMessage}</p>}

          <div className="form-group">
            <label className="form-label">Description *</label>
            <textarea
              className="form-input"
              style={{ minHeight: '120px', resize: 'vertical' }}
              placeholder="Provide a detailed description of the item, condition, accessories included, and rules..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Category *</label>
              <select
                className="form-input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
              >
                {categories.map(cat => (
                  <option key={cat} value={cat} style={{ background: 'var(--bg-secondary)' }}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Condition *</label>
              <select
                className="form-input"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                required
              >
                {conditions.map(c => (
                  <option key={c} value={c} style={{ background: 'var(--bg-secondary)' }}>{c}</option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Original Price (INR) *</label>
              <div style={{ position: 'relative' }}>
                <DollarSign size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="number"
                  className="form-input"
                  style={{ paddingLeft: '2.5rem' }}
                  placeholder="e.g. 45000"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 2fr', gap: '1rem', marginBottom: '1.25rem' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Rental Rate Amount (INR) *</label>
              <div style={{ position: 'relative' }}>
                <DollarSign size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="number"
                  className="form-input"
                  style={{ paddingLeft: '2.5rem' }}
                  placeholder="e.g. 500"
                  value={rentalAmount}
                  onChange={(e) => setRentalAmount(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Rate Period *</label>
              <select
                className="form-input"
                value={rentalPeriod}
                onChange={(e) => setRentalPeriod(e.target.value)}
                required
              >
                <option value="daily" style={{ background: 'var(--bg-secondary)' }}>daily</option>
                <option value="hourly" style={{ background: 'var(--bg-secondary)' }}>hourly</option>
                <option value="weekly" style={{ background: 'var(--bg-secondary)' }}>weekly</option>
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Refundable Deposit (INR) *</label>
              <div style={{ position: 'relative' }}>
                <DollarSign size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="number"
                  className="form-input"
                  style={{ paddingLeft: '2.5rem' }}
                  placeholder="e.g. 2000"
                  value={deposit}
                  onChange={(e) => setDeposit(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Pickup Location *</label>
              <div style={{ position: 'relative' }}>
                <MapPin size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: '2.5rem' }}
                  placeholder="e.g. Hostel block C Room 304"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Image URL (Optional)</label>
              <div style={{ position: 'relative' }}>
                <Image size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: '2.5rem' }}
                  placeholder="https://example.com/image.jpg"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                />
              </div>
            </div>
          </div>

          {editItemId && (
            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <label className="form-label">Item Listing Status *</label>
              <select
                className="form-input"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={status === 'rented'}
                required
              >
                <option value="available" style={{ background: 'var(--bg-secondary)' }}>Available for Rent</option>
                <option value="maintenance" style={{ background: 'var(--bg-secondary)' }}>Under Maintenance / Temp Hidden</option>
                {status === 'rented' && <option value="rented" style={{ background: 'var(--bg-secondary)' }}>Rented Out (Locks Automatically)</option>}
              </select>
              {status === 'rented' && <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Item is currently active in a transaction cycle. Return it via transaction portal to unlock status updates.</p>}
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Search Tags (comma-separated)</label>
            <div style={{ position: 'relative' }}>
              <Clipboard size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="form-input"
                style={{ paddingLeft: '2.5rem' }}
                placeholder="camera, photography, electronics, amity"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '1.5rem' }}
            disabled={loading}
          >
            {loading ? (editItemId ? 'Saving Changes...' : 'Publishing...') : (editItemId ? 'Save Changes' : 'Publish Listing')}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateListing;

import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { X, Camera, AlertTriangle } from 'lucide-react';

// A real camera-based QR scanner. Opens getUserMedia, draws frames to a
// hidden canvas, and runs jsQR on each frame looking for a code. Once a
// valid code is found it's reported back via onScan and the camera stops.
//
// expectedTransactionId / expectedType let us validate that the scanned QR
// actually belongs to this transaction and this handshake stage (pickup vs
// return) rather than blindly trusting any 6-digit number someone shows us.
const QRScannerModal = ({ expectedTransactionId, expectedType, onScan, onClose }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' }
        });
        if (cancelled) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          tick();
        }
      } catch (err) {
        console.error('Camera access error:', err);
        setError('Could not access camera. Check browser permissions, or enter the PIN manually instead.');
      }
    };

    const tick = () => {
      if (cancelled) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);

        if (code) {
          handleDecoded(code.data);
          return; // stop the loop, handleDecoded will close or show an error
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    const handleDecoded = (rawText) => {
      let payload;
      try {
        payload = JSON.parse(rawText);
      } catch {
        setError('Scanned code is not a valid CampusShare handshake QR.');
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (payload.transactionId !== expectedTransactionId) {
        setError('This QR code belongs to a different transaction.');
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (payload.type !== expectedType) {
        setError(`This QR code is for a ${payload.type} handshake, not ${expectedType}.`);
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      setError('');
      onScan(payload.code);
    };

    startCamera();

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, [expectedTransactionId, expectedType, onScan]);

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      background: 'rgba(11, 15, 25, 0.92)',
      zIndex: 2000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.5rem'
    }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '420px', padding: '1.5rem', position: 'relative' }}>
        <button
          onClick={onClose}
          style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
        >
          <X size={20} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--primary)' }}>
          <Camera size={20} />
          <h3 style={{ fontSize: '1.1rem', margin: 0 }}>Scan Handshake QR</h3>
        </div>

        {error && (
          <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.5rem',
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid var(--error)',
            color: '#fca5a5',
            padding: '0.65rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.8rem',
            marginBottom: '1rem'
          }}>
            <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{error}</span>
          </div>
        )}

        <div style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '1',
          borderRadius: 'var(--radius-md)',
          overflow: 'hidden',
          background: '#000',
          border: '1px solid var(--glass-border)'
        }}>
          <video
            ref={videoRef}
            playsInline
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          {/* Scan target frame overlay */}
          <div style={{
            position: 'absolute',
            top: '15%',
            left: '15%',
            right: '15%',
            bottom: '15%',
            border: '2px solid var(--primary)',
            borderRadius: 'var(--radius-sm)',
            boxShadow: '0 0 0 2000px rgba(0,0,0,0.35)'
          }} />
        </div>

        <canvas ref={canvasRef} style={{ display: 'none' }} />

        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'center', marginTop: '1rem' }}>
          Point the camera at the other person's handshake QR code.
        </p>
      </div>
    </div>
  );
};

export default QRScannerModal;

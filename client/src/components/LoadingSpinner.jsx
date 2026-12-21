import React from 'react';
import { Spinner } from 'react-bootstrap';

const LoadingSpinner = ({ label = 'Loading...', fullScreen = false }) => {
  if (fullScreen) {
    return (
      <div
        className="d-flex flex-column align-items-center justify-content-center gap-3"
        style={{ minHeight: '100vh', background: 'var(--ss-bg)' }}
      >
        <Spinner animation="border" variant="primary" style={{ width: '2.5rem', height: '2.5rem' }} />
        <span style={{ color: 'var(--ss-text-secondary)', fontSize: '0.92rem' }}>{label}</span>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 gap-2">
      <Spinner animation="border" variant="primary" />
      <span style={{ color: 'var(--ss-text-secondary)', fontSize: '0.88rem' }}>{label}</span>
    </div>
  );
};

export default LoadingSpinner;

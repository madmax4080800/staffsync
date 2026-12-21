import React from 'react';
import { Inbox } from 'lucide-react';

const EmptyState = ({ icon: Icon = Inbox, title = 'No data found', description = '', action = null }) => (
  <div className="text-center py-5 px-3">
    <div
      className="d-inline-flex align-items-center justify-content-center mb-3"
      style={{
        width: 54,
        height: 54,
        borderRadius: 16,
        background: 'rgba(148, 163, 184, 0.08)',
        color: 'var(--ss-text-secondary)',
      }}
    >
      <Icon size={26} />
    </div>
    <h6 className="mb-1 fw-semibold" style={{ color: 'var(--ss-text)' }}>
      {title}
    </h6>
    {description && (
      <p className="mb-3 mx-auto" style={{ color: 'var(--ss-text-secondary)', fontSize: '0.86rem', maxWidth: 380 }}>
        {description}
      </p>
    )}
    {action}
  </div>
);

export default EmptyState;

import React from 'react';

export default function BusyOverlay({
  open,
  title = 'Working…',
  message,
}: {
  open: boolean;
  title?: string;
  message?: string;
}) {
  if (!open) return null;

  return (
    <div className="busy-overlay" role="dialog" aria-modal="true">
      <div className="busy-overlay-card">
        <div className="busy-ring" aria-hidden="true">
          <div className="busy-ring-inner">ST</div>
        </div>
        <div className="busy-overlay-text">
          <div className="busy-overlay-title">{title}</div>
          {message ? <div className="busy-overlay-message">{message}</div> : null}
        </div>
      </div>
    </div>
  );
}

import React from 'react';
import { getAvatarStyle, getInitials } from '../utils/avatar';

const Client = ({ username, isCurrentUser = false }) => {
  const palette = getAvatarStyle(username);
  const initials = getInitials(username);

  return (
    <li className={`client-row ${isCurrentUser ? 'client-row--self' : ''}`}>
      <div className="client-avatar-wrap">
        <div
          className="client-avatar"
          style={{
            background: palette.bg,
            borderColor: palette.border,
            color: palette.text,
          }}
          aria-hidden="true"
        >
          {initials}
        </div>
        <span className="client-status-dot" aria-hidden="true" />
      </div>
      <div className="client-info">
        <span className="client-name" title={username}>
          {username}
        </span>
        <span className="client-meta">
          {isCurrentUser ? 'You · Editing' : 'Active in room'}
        </span>
      </div>
    </li>
  );
};

export default Client;

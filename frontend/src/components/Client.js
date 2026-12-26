import React from 'react';
import { getAvatarStyle, getInitials } from '../utils/avatar';

const Client = ({ username, isCurrentUser = false }) => {
  const palette = getAvatarStyle(username);
  const initials = getInitials(username);

  return (
    <li className="client-row">
      <div className="client-avatar-wrap">
        <div
          className="client-avatar"
          style={{
            background: palette.bg,
            color: palette.text,
          }}
          aria-hidden="true"
        >
          {initials}
        </div>
        <span className="client-status-dot" aria-hidden="true" />
      </div>
      <span className="client-name" title={username}>
        {username}
      </span>
      {isCurrentUser && <span className="client-self-tag">You</span>}
    </li>
  );
};

export default Client;

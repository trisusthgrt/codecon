import React, { useState, useEffect, useRef } from 'react';
import { v4 as uuidV4 } from 'uuid';
import toast from 'react-hot-toast';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BrandMark,
  ArrowRightIcon,
  ClipboardIcon,
  ShuffleIcon,
  CopyIcon,
  CheckIcon,
  AlertCircleIcon,
  SunIcon,
  MoonIcon,
  HistoryIcon,
  XIcon,
  LanguageBadge,
} from '../../shared/ui/Icons';
import { useTheme } from '../../app/ThemeContext';
import { LANGUAGE_META, getLanguageMeta } from '../languages/catalog';
import {
  getRecentRooms,
  removeRecentRoom,
  formatRelativeTime,
} from './recentRooms';

const USERNAME_STORAGE_KEY = 'codecon:username';

const RoomLauncher = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { theme, toggleTheme } = useTheme();
  const usernameInputRef = useRef(null);
  const roomInputRef = useRef(null);

  const inviteRoom = searchParams.get('room') || '';

  const [mode, setMode] = useState('join');
  const [roomId, setRoomId] = useState(inviteRoom);
  const [newRoomId, setNewRoomId] = useState(() => uuidV4());
  const [selectedLang, setSelectedLang] = useState('javascript');
  const [username, setUsername] = useState(() => {
    try {
      return localStorage.getItem(USERNAME_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [touched, setTouched] = useState({ roomId: false, username: false });
  const [submitted, setSubmitted] = useState(false);
  const [copiedNewId, setCopiedNewId] = useState(false);
  const [recentRooms, setRecentRooms] = useState(() => getRecentRooms());

  useEffect(() => {
    document.title = 'CodeCon — Collaborative Code Editor';
    if (inviteRoom) {
      setMode('join');
      setRoomId(inviteRoom);
      if (!username) {
        usernameInputRef.current?.focus();
      }
    }
  }, [inviteRoom, username]);

  const trimmedRoomId = roomId.trim();
  const trimmedUsername = username.trim();

  const roomError =
    mode === 'join' && (touched.roomId || submitted) && !trimmedRoomId
      ? 'Enter a room ID or switch to New room.'
      : '';
  const usernameError =
    (touched.username || submitted) && !trimmedUsername
      ? 'Enter your display name.'
      : '';

  const enterRoom = (targetRoomId, targetUsername, initialLanguage = null) => {
    try {
      localStorage.setItem(USERNAME_STORAGE_KEY, targetUsername);
    } catch {
      // Ignore storage errors
    }
    navigate(`/editor/${encodeURIComponent(targetRoomId)}`, {
      state: {
        username: targetUsername,
        ...(initialLanguage ? { language: initialLanguage } : {}),
      },
    });
  };

  const handlePasteRoomId = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        let cleaned = text.trim();
        try {
          const parsed = new URL(cleaned);
          const param = parsed.searchParams.get('room');
          if (param) cleaned = param;
          else if (parsed.pathname.includes('/editor/')) {
            cleaned = parsed.pathname.split('/editor/')[1].split('/')[0];
          }
        } catch {
          // Raw room ID
        }
        setRoomId(cleaned);
        setTouched((prev) => ({ ...prev, roomId: true }));
        toast.success('Room ID pasted');
        if (!trimmedUsername) usernameInputRef.current?.focus();
      } else {
        toast.error('Clipboard is empty');
      }
    } catch {
      toast.error('Paste manually with Ctrl+V');
      roomInputRef.current?.focus();
    }
  };

  const handleRegenerateId = () => {
    setNewRoomId(uuidV4());
    setCopiedNewId(false);
  };

  const handleCopyNewId = async () => {
    try {
      await navigator.clipboard.writeText(newRoomId);
      setCopiedNewId(true);
      toast.success('Room ID copied');
      setTimeout(() => setCopiedNewId(false), 1800);
    } catch {
      toast.error('Could not copy room ID');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);

    if (mode === 'join' && !trimmedRoomId) {
      roomInputRef.current?.focus();
      return;
    }
    if (!trimmedUsername) {
      usernameInputRef.current?.focus();
      return;
    }

    if (mode === 'create') {
      enterRoom(newRoomId, trimmedUsername, selectedLang);
    } else {
      enterRoom(trimmedRoomId, trimmedUsername);
    }
  };

  const handleRejoinRecent = (room) => {
    if (!trimmedUsername) {
      setMode('join');
      setRoomId(room.id);
      setTouched((prev) => ({ ...prev, username: true }));
      toast('Enter your display name to rejoin');
      usernameInputRef.current?.focus();
      return;
    }
    enterRoom(room.id, trimmedUsername, room.language);
  };

  const handleRemoveRecent = (e, id) => {
    e.stopPropagation();
    setRecentRooms(removeRecentRoom(id));
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setSubmitted(false);
    setTouched({ roomId: false, username: false });
  };

  return (
    <div className="home-shell">
      <header className="home-header">
        <div className="brand-lockup">
          <BrandMark size={26} />
          <span className="brand-lockup__name">CodeCon</span>
        </div>

        <div className="home-header__actions">
          <span className="home-status">
            <span className="home-status__dot" aria-hidden="true" />
            <span className="home-status__long">All runtimes operational</span>
            <span className="home-status__short">Online</span>
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
          >
            <span key={theme} className="theme-icon-swap">
              {theme === 'dark' ? <SunIcon size={15} /> : <MoonIcon size={15} />}
            </span>
          </button>
        </div>
      </header>

      <main className="home-main">
        <div className="home-intro">
          <h1 className="home-title">
            Shared code rooms, ready in seconds.
          </h1>
          <p className="home-lead">
            A fast, distraction-free collaborative editor for pair programming,
            technical interviews, and live debugging. Share a room ID and run
            code directly in the browser.
          </p>

          <div className="runtimes-block">
            <h2 className="home-section-label">Supported runtimes</h2>
            <ul className="runtimes-grid">
              {LANGUAGE_META.map((lang) => (
                <li key={lang.id} className="runtime-item">
                  <LanguageBadge lang={lang} size="xs" />
                  <span className="runtime-item__name">{lang.label}</span>
                  <span className="runtime-item__ver">{lang.version}</span>
                </li>
              ))}
            </ul>
          </div>

          {recentRooms.length > 0 && (
            <div className="recent-block">
              <div className="recent-block__head">
                <HistoryIcon size={13} />
                <h2 className="home-section-label">Recent rooms</h2>
              </div>
              <ul className="recent-list cc-scroll">
                {recentRooms.map((room) => {
                  const meta = getLanguageMeta(room.language);
                  const shortId =
                    room.id.length > 18
                      ? `${room.id.slice(0, 8)}...${room.id.slice(-6)}`
                      : room.id;
                  return (
                    <li key={room.id} className="recent-item">
                      <button
                        type="button"
                        className="recent-item__btn"
                        onClick={() => handleRejoinRecent(room)}
                      >
                        <LanguageBadge lang={meta} size="xs" />
                        <code className="recent-item__id">{shortId}</code>
                        <span className="recent-item__time">
                          {formatRelativeTime(room.lastVisited)}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="recent-item__remove"
                        onClick={(e) => handleRemoveRecent(e, room.id)}
                        aria-label={`Remove room ${shortId} from recent list`}
                        title="Remove"
                      >
                        <XIcon size={12} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        <section className="home-card-wrap" aria-label="Workspace launcher">
          <div className="home-card">
            <div className="mode-tabs" role="tablist" aria-label="Room action">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'join'}
                className={`mode-tab ${mode === 'join' ? 'is-active' : ''}`}
                onClick={() => switchMode('join')}
              >
                Join room
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'create'}
                className={`mode-tab ${mode === 'create' ? 'is-active' : ''}`}
                onClick={() => switchMode('create')}
              >
                New room
              </button>
            </div>

            <form key={mode} className="home-form" onSubmit={handleSubmit} noValidate>
              {mode === 'join' ? (
                <div className="field">
                  <label htmlFor="roomId" className="field__label">
                    Room ID
                  </label>
                  <div className={`field__control ${roomError ? 'has-error' : ''}`}>
                    <input
                      ref={roomInputRef}
                      id="roomId"
                      name="roomId"
                      type="text"
                      className="field__input field__input--mono"
                      placeholder="Enter or paste room ID"
                      value={roomId}
                      onChange={(e) => setRoomId(e.target.value)}
                      onBlur={() => setTouched((prev) => ({ ...prev, roomId: true }))}
                      autoComplete="off"
                      spellCheck="false"
                      aria-invalid={Boolean(roomError)}
                      aria-describedby={roomError ? 'roomId-error' : undefined}
                      required
                    />
                    <button
                      type="button"
                      className="field__text-btn"
                      onClick={handlePasteRoomId}
                      title="Paste room ID or invite link"
                    >
                      <ClipboardIcon size={13} />
                      <span>Paste</span>
                    </button>
                  </div>
                  {roomError && (
                    <p id="roomId-error" className="field__error" role="alert">
                      <AlertCircleIcon size={13} />
                      <span>{roomError}</span>
                    </p>
                  )}
                </div>
              ) : (
                <>
                  <div className="field">
                    <span className="field__label">Generated room ID</span>
                    <div className="field__control field__control--readonly">
                      <code className="field__mono-value" title={newRoomId}>
                        {newRoomId}
                      </code>
                      <div className="field__actions">
                        <button
                          type="button"
                          className="field__icon-btn"
                          onClick={handleCopyNewId}
                          aria-label="Copy room ID"
                          title="Copy room ID"
                        >
                          {copiedNewId ? (
                            <CheckIcon size={13} className="text-success" />
                          ) : (
                            <CopyIcon size={13} />
                          )}
                        </button>
                        <button
                          type="button"
                          className="field__icon-btn"
                          onClick={handleRegenerateId}
                          aria-label="Generate another room ID"
                          title="Regenerate"
                        >
                          <ShuffleIcon size={13} />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="field">
                    <span className="field__label">Default language</span>
                    <div className="lang-pills" role="group" aria-label="Default language">
                      {LANGUAGE_META.map((lang) => (
                        <button
                          key={lang.id}
                          type="button"
                          className={`lang-pill ${
                            selectedLang === lang.id ? 'is-active' : ''
                          }`}
                          onClick={() => setSelectedLang(lang.id)}
                          aria-pressed={selectedLang === lang.id}
                        >
                          <span>{lang.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div className="field">
                <label htmlFor="username" className="field__label">
                  Display name
                </label>
                <div className={`field__control ${usernameError ? 'has-error' : ''}`}>
                  <input
                    ref={usernameInputRef}
                    id="username"
                    name="username"
                    type="text"
                    className="field__input"
                    placeholder="e.g. Alex Rivera"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    onBlur={() =>
                      setTouched((prev) => ({ ...prev, username: true }))
                    }
                    autoComplete="nickname"
                    maxLength={28}
                    aria-invalid={Boolean(usernameError)}
                    aria-describedby={usernameError ? 'username-error' : undefined}
                    required
                  />
                </div>
                {usernameError && (
                  <p id="username-error" className="field__error" role="alert">
                    <AlertCircleIcon size={13} />
                    <span>{usernameError}</span>
                  </p>
                )}
              </div>

              <button type="submit" className="btn-primary btn-full">
                <span>
                  {mode === 'create' ? 'Create and open room' : 'Join room'}
                </span>
                <ArrowRightIcon size={15} />
              </button>
            </form>

            <p className="home-card__hint">
              Anyone with the room ID can collaborate in real time.
            </p>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <span>CodeCon</span>
        <span className="home-footer__sep" aria-hidden="true">·</span>
        <span>WebSocket real-time sync</span>
        <span className="home-footer__sep" aria-hidden="true">·</span>
        <span>Isolated cloud execution</span>
      </footer>
    </div>
  );
};

export default RoomLauncher;

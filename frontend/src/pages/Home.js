import React, { useState, useEffect, useRef } from 'react';
import { v4 as uuidV4 } from 'uuid';
import toast from 'react-hot-toast';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BrandMark,
  ArrowRightIcon,
  PlusIcon,
  HashIcon,
  UserIcon,
  ClipboardIcon,
  ShuffleIcon,
  UsersIcon,
  TerminalIcon,
  ZapIcon,
  AlertCircleIcon,
  CheckIcon,
  CodeIcon,
} from '../components/Icons';
import { getAvatarStyle, getInitials } from '../utils/avatar';

const USERNAME_STORAGE_KEY = 'codecon:username';

const Home = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const usernameInputRef = useRef(null);
  const roomInputRef = useRef(null);

  const [roomId, setRoomId] = useState(() => searchParams.get('room') || '');
  const [username, setUsername] = useState(() => {
    try {
      return localStorage.getItem(USERNAME_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [touched, setTouched] = useState({ roomId: false, username: false });
  const [submitted, setSubmitted] = useState(false);
  const [justGenerated, setJustGenerated] = useState(false);

  useEffect(() => {
    document.title = 'CodeCon — Real-time Collaborative IDE';
    const inviteRoom = searchParams.get('room');
    if (inviteRoom) {
      setRoomId(inviteRoom);
      if (!username) {
        usernameInputRef.current?.focus();
      }
    }
  }, [searchParams, username]);

  const trimmedRoomId = roomId.trim();
  const trimmedUsername = username.trim();

  const roomError =
    (touched.roomId || submitted) && !trimmedRoomId
      ? 'Enter or generate a room ID to continue.'
      : '';
  const usernameError =
    (touched.username || submitted) && !trimmedUsername
      ? 'Enter your display name so collaborators can recognize you.'
      : '';

  const navigateToRoom = (targetRoomId, targetUsername) => {
    try {
      localStorage.setItem(USERNAME_STORAGE_KEY, targetUsername);
    } catch {
      // Ignore storage quota / privacy mode failures
    }
    navigate(`/editor/${encodeURIComponent(targetRoomId)}`, {
      state: { username: targetUsername },
    });
  };

  const handleGenerateRoomId = () => {
    const id = uuidV4();
    setRoomId(id);
    setTouched((prev) => ({ ...prev, roomId: true }));
    setJustGenerated(true);
    setTimeout(() => setJustGenerated(false), 1600);
    toast.success('New room ID generated');
    if (!trimmedUsername) {
      usernameInputRef.current?.focus();
    }
  };

  const handleCreateInstantRoom = () => {
    const id = uuidV4();
    setRoomId(id);
    if (!trimmedUsername) {
      setTouched({ roomId: true, username: true });
      toast.success('Room created — enter your name to join');
      usernameInputRef.current?.focus();
      return;
    }
    toast.success('Created a new room');
    navigateToRoom(id, trimmedUsername);
  };

  const handlePasteRoomId = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        // Accept full invite URLs as well as raw room IDs
        let cleaned = text.trim();
        try {
          const parsed = new URL(cleaned);
          const param = parsed.searchParams.get('room');
          if (param) cleaned = param;
          else if (parsed.pathname.includes('/editor/')) {
            cleaned = parsed.pathname.split('/editor/')[1].split('/')[0];
          }
        } catch {
          // Not a URL, keep raw ID
        }
        setRoomId(cleaned);
        setTouched((prev) => ({ ...prev, roomId: true }));
        toast.success('Room ID pasted');
        if (!trimmedUsername) usernameInputRef.current?.focus();
      } else {
        toast.error('Clipboard is empty');
      }
    } catch {
      toast.error('Clipboard access denied — paste manually with Ctrl+V');
      roomInputRef.current?.focus();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (!trimmedRoomId) {
      roomInputRef.current?.focus();
      return;
    }
    if (!trimmedUsername) {
      usernameInputRef.current?.focus();
      return;
    }
    navigateToRoom(trimmedRoomId, trimmedUsername);
  };

  const previewPalette = getAvatarStyle(trimmedUsername || 'You');
  const previewInitials = trimmedUsername ? getInitials(trimmedUsername) : null;

  return (
    <div className="home-shell">
      <div className="home-bg" aria-hidden="true">
        <div className="home-bg__grid" />
        <div className="home-bg__glow" />
        <div className="home-bg__glow home-bg__glow--secondary" />
      </div>

      <header className="home-topbar">
        <div className="brand-lockup">
          <BrandMark size={30} />
          <div className="brand-lockup__text">
            <span className="brand-lockup__name">CodeCon</span>
            <span className="brand-lockup__tag">Collaborative IDE</span>
          </div>
        </div>
        <div className="home-topbar__meta">
          <span className="status-pill status-pill--live">
            <span className="status-dot" aria-hidden="true" />
            <span className="status-pill__long">Sync Engine Ready</span>
            <span className="status-pill__short">Ready</span>
          </span>
        </div>
      </header>

      <main className="home-main">
        <section className="home-hero" aria-labelledby="home-heading">
          <div className="hero-eyebrow">
            <ZapIcon size={13} />
            <span>Real-time multiplayer coding workspace</span>
          </div>

          <h1 id="home-heading" className="hero-title">
            Code together.
            <br />
            <span className="hero-title__accent">Execute instantly.</span>
          </h1>

          <p className="hero-subtitle">
            Spin up a shared room in one click, write code side by side with
            zero-latency sync, and run across 6 languages right in the browser.
          </p>

          <div className="hero-preview" aria-hidden="true">
            <div className="hero-preview__bar">
              <div className="window-dots">
                <span />
                <span />
                <span />
              </div>
              <div className="hero-preview__tab">
                <CodeIcon size={12} />
                <span>workspace.ts</span>
              </div>
              <div className="hero-preview__peers">
                <span className="mini-avatar mini-avatar--a">AK</span>
                <span className="mini-avatar mini-avatar--b">SR</span>
                <span className="hero-preview__live">2 live</span>
              </div>
            </div>
            <div className="hero-preview__code">
              <div className="code-line">
                <span className="ln">1</span>
                <span>
                  <em className="tok-kw">async function</em>{' '}
                  <em className="tok-fn">syncSession</em>(roomId:{' '}
                  <em className="tok-ty">string</em>) {'{'}
                </span>
              </div>
              <div className="code-line">
                <span className="ln">2</span>
                <span>
                  {'  '}
                  <em className="tok-kw">const</em> channel ={' '}
                  <em className="tok-kw">await</em> connect(roomId);
                </span>
              </div>
              <div className="code-line code-line--active">
                <span className="ln">3</span>
                <span>
                  {'  '}channel.<em className="tok-fn">broadcast</em>(
                  <em className="tok-str">&quot;ready&quot;</em>);
                  <span className="cursor-tag">
                    <span className="cursor-caret" />
                    <span className="cursor-label">Sushobhan</span>
                  </span>
                </span>
              </div>
              <div className="code-line">
                <span className="ln">4</span>
                <span>{'}'}</span>
              </div>
            </div>
            <div className="hero-preview__output">
              <TerminalIcon size={12} />
              <span className="hero-preview__ok">Output: Session ready</span>
              <span className="hero-preview__time">38ms</span>
            </div>
          </div>

          <ul className="hero-features">
            <li>
              <span className="feature-icon">
                <UsersIcon size={15} />
              </span>
              <div>
                <strong>Live Presence</strong>
                <span>See everyone collaborating in real time</span>
              </div>
            </li>
            <li>
              <span className="feature-icon">
                <TerminalIcon size={15} />
              </span>
              <div>
                <strong>6 Runtimes</strong>
                <span>JS, TS, Python, Java, C# and PHP</span>
              </div>
            </li>
            <li>
              <span className="feature-icon">
                <ZapIcon size={15} />
              </span>
              <div>
                <strong>Zero Setup</strong>
                <span>Share a room ID or link to pair instantly</span>
              </div>
            </li>
          </ul>
        </section>

        <section className="home-card-wrap" aria-label="Join or create a room">
          <div className="home-card">
            <div className="home-card__header">
              <h2>Join a workspace</h2>
              <p>Paste an invitation ID or start a fresh collaborative room.</p>
            </div>

            <form className="home-form" onSubmit={handleSubmit} noValidate>
              <div className="field">
                <label htmlFor="roomId" className="field__label">
                  Room ID
                </label>
                <div
                  className={`field__control ${roomError ? 'has-error' : ''}`}
                >
                  <HashIcon size={15} className="field__leading" />
                  <input
                    ref={roomInputRef}
                    id="roomId"
                    name="roomId"
                    type="text"
                    className="field__input field__input--mono"
                    placeholder="Paste room ID..."
                    value={roomId}
                    onChange={(e) => setRoomId(e.target.value)}
                    onBlur={() => setTouched((prev) => ({ ...prev, roomId: true }))}
                    autoComplete="off"
                    spellCheck="false"
                    aria-invalid={Boolean(roomError)}
                    aria-describedby={roomError ? 'roomId-error' : undefined}
                    required
                  />
                  <div className="field__actions">
                    <button
                      type="button"
                      className="field__icon-btn"
                      onClick={handlePasteRoomId}
                      title="Paste from clipboard"
                      aria-label="Paste room ID from clipboard"
                    >
                      <ClipboardIcon size={14} />
                    </button>
                    <button
                      type="button"
                      className={`field__icon-btn ${justGenerated ? 'is-success' : ''}`}
                      onClick={handleGenerateRoomId}
                      title="Generate random room ID"
                      aria-label="Generate random room ID"
                    >
                      {justGenerated ? (
                        <CheckIcon size={14} />
                      ) : (
                        <ShuffleIcon size={14} />
                      )}
                    </button>
                  </div>
                </div>
                {roomError && (
                  <p id="roomId-error" className="field__error" role="alert">
                    <AlertCircleIcon size={13} />
                    <span>{roomError}</span>
                  </p>
                )}
              </div>

              <div className="field">
                <label htmlFor="username" className="field__label">
                  Display name
                </label>
                <div
                  className={`field__control ${usernameError ? 'has-error' : ''}`}
                >
                  {previewInitials ? (
                    <span
                      className="field__avatar-preview"
                      style={{
                        background: previewPalette.bg,
                        borderColor: previewPalette.border,
                        color: previewPalette.text,
                      }}
                      aria-hidden="true"
                    >
                      {previewInitials}
                    </span>
                  ) : (
                    <UserIcon size={15} className="field__leading" />
                  )}
                  <input
                    ref={usernameInputRef}
                    id="username"
                    name="username"
                    type="text"
                    className="field__input"
                    placeholder="Your name (e.g. Alex)"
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
                <span>Enter Workspace</span>
                <ArrowRightIcon size={16} />
              </button>
            </form>

            <div className="home-divider" role="separator">
              <span>or</span>
            </div>

            <button
              type="button"
              className="btn-secondary btn-full"
              onClick={handleCreateInstantRoom}
            >
              <PlusIcon size={15} />
              <span>Create a new instant room</span>
            </button>

            <p className="home-card__footnote">
              Press <kbd className="kbd">Enter</kbd> to join immediately after
              entering your details.
            </p>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <span>CodeCon</span>
        <span className="home-footer__dot" aria-hidden="true" />
        <span>Real-time pair programming &amp; cloud code execution</span>
      </footer>
    </div>
  );
};

export default Home;

import React, { useState, useRef, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  useLocation,
  useNavigate,
  Navigate,
  useParams,
} from 'react-router-dom';
import ACTIONS from '../Actions';
import Client from '../components/Client';
import Editor from '../components/Editor';
import LanguagePicker from '../components/LanguagePicker';
import { initSocket } from '../socket';
import { executeCode } from '../api';
import { CODE_SNIPPETS, getLanguageMeta } from '../constants';
import { getAvatarStyle, getInitials } from '../utils/avatar';
import { saveRecentRoom } from '../utils/recentRooms';
import { useTheme } from '../components/ThemeContext';
import {
  BrandMark,
  PlayIcon,
  CopyIcon,
  CheckIcon,
  LogOutIcon,
  TerminalIcon,
  TrashIcon,
  SidebarIcon,
  ColumnsIcon,
  RowsIcon,
  DownloadIcon,
  FileCodeIcon,
  ShareIcon,
  LoaderIcon,
  AlertCircleIcon,
  CheckCircleIcon,
  ClockIcon,
  UsersIcon,
  PlusIcon,
  MinusIcon,
  WrapTextIcon,
  XIcon,
  SunIcon,
  MoonIcon,
  LanguageBadge,
} from '../components/Icons';

const DEFAULT_SPLIT_RATIO = 62;

const RoomEditor = ({ roomId }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const currentUsername = location.state?.username || '';
  const initialLang = getLanguageMeta(location.state?.language || 'javascript').id;

  const [language, setLanguage] = useState(initialLang);
  const [clients, setClients] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState('connecting');

  // Execution & console state
  const [output, setOutput] = useState('');
  const [outputState, setOutputState] = useState('idle'); // idle | running | success | error
  const [execMeta, setExecMeta] = useState(null); // { durationMs, exitCode }

  // Workspace layout & preferences
  const [isCompact, setIsCompact] = useState(
    () => typeof window !== 'undefined' && window.innerWidth <= 720
  );
  const [sidebarOpen, setSidebarOpen] = useState(
    () => typeof window !== 'undefined' && window.innerWidth > 960
  );
  const [splitLayout, setSplitLayout] = useState('horizontal'); // horizontal (side-by-side) | vertical (stacked)
  const [mobileView, setMobileView] = useState('code'); // code | split | output (active when isCompact)
  const [hasUnreadOutput, setHasUnreadOutput] = useState(false);
  const [splitRatio, setSplitRatio] = useState(DEFAULT_SPLIT_RATIO);
  const [fontSize, setFontSize] = useState(14);
  const [wordWrap, setWordWrap] = useState(false);
  const [tabSize, setTabSize] = useState(2);
  const [cursorInfo, setCursorInfo] = useState({
    line: 1,
    ch: 1,
    selectedLength: 0,
  });

  const isCompactRef = useRef(isCompact);
  const mobileViewRef = useRef(mobileView);
  isCompactRef.current = isCompact;
  mobileViewRef.current = mobileView;

  const effectiveSplitLayout = isCompact ? 'vertical' : splitLayout;

  // Keep layout flags synchronized with viewport breakpoints
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;

    const compactMq = window.matchMedia('(max-width: 720px)');
    const sidebarMq = window.matchMedia('(max-width: 960px)');

    const handleCompactChange = (e) => {
      setIsCompact(e.matches);
    };
    const handleSidebarChange = (e) => {
      setSidebarOpen(!e.matches);
    };

    setIsCompact(compactMq.matches);

    if (compactMq.addEventListener) {
      compactMq.addEventListener('change', handleCompactChange);
      sidebarMq.addEventListener('change', handleSidebarChange);
    } else {
      compactMq.addListener(handleCompactChange);
      sidebarMq.addListener(handleSidebarChange);
    }

    return () => {
      if (compactMq.removeEventListener) {
        compactMq.removeEventListener('change', handleCompactChange);
        sidebarMq.removeEventListener('change', handleSidebarChange);
      } else {
        compactMq.removeListener(handleCompactChange);
        sidebarMq.removeListener(handleSidebarChange);
      }
    };
  }, []);

  // Micro-interaction copy states
  const [copiedId, setCopiedId] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedOutput, setCopiedOutput] = useState(false);

  const socketRef = useRef(null);
  const hasRoomDocumentRef = useRef(false);
  const languageRef = useRef(initialLang);
  const codeRef = useRef(CODE_SNIPPETS[initialLang]);
  const draftsRef = useRef(new Map([[initialLang, CODE_SNIPPETS[initialLang]]]));
  const executionIdRef = useRef(0);
  const editorInstanceRef = useRef(null);
  const workbenchRef = useRef(null);
  const isDraggingRef = useRef(false);

  const langMeta = getLanguageMeta(language);

  useEffect(() => {
    document.title = `${langMeta.fileName} — CodeCon`;
  }, [langMeta.fileName]);

  useEffect(() => {
    if (currentUsername && roomId) {
      saveRecentRoom(roomId, language);
    }
  }, [roomId, language, currentUsername]);

  const clearOutput = useCallback(() => {
    executionIdRef.current += 1;
    setOutput('');
    setOutputState('idle');
    setExecMeta(null);
  }, []);

  const applyDocument = useCallback((nextLanguage, code) => {
    const languageChanged = languageRef.current !== nextLanguage;
    languageRef.current = nextLanguage;
    codeRef.current = code;
    draftsRef.current.set(nextLanguage, code);
    if (languageChanged) {
      setLanguage(nextLanguage);
      clearOutput();
    }

    const editor = editorInstanceRef.current;
    if (!editor) return;
    if (editor.getValue() !== code) {
      const cursor = editor.getCursor();
      const scroll = editor.getScrollInfo();
      editor.setValue(code);
      if (!languageChanged) {
        editor.setCursor(cursor);
        editor.scrollTo(scroll.left, scroll.top);
      }
    }
    if (languageChanged) editor.clearHistory();
  }, [clearOutput]);

  // Socket lifecycle
  useEffect(() => {
    if (!currentUsername) return undefined;
    let isMounted = true;

    const handleErrors = (err) => {
      console.error('Socket error:', err);
      setConnectionStatus('offline');
      toast.error('Connection failed. Please try again.');
      navigate('/');
    };

    const init = async () => {
      try {
        const socket = await initSocket();
        if (!isMounted) {
          socket.disconnect();
          return;
        }
        socketRef.current = socket;
        const join = () => {
          setConnectionStatus('connected');
          socket.emit(ACTIONS.JOIN, {
            roomId,
            username: currentUsername,
            language: languageRef.current,
            code: codeRef.current,
          });
        };

        socket.on('connect', join);
        socket.on('disconnect', () => {
          setConnectionStatus('offline');
        });
        socket.on('connect_error', handleErrors);
        socket.on('connect_failed', handleErrors);

        socket.on(ACTIONS.JOINED, ({ clients: roomClients, username, socketId, document }) => {
          if (username && username !== currentUsername) {
            toast.success(`${username} joined the room`);
          }
          setClients(roomClients);
          setConnectionStatus('connected');
          if (socketId === socket.id) {
            hasRoomDocumentRef.current = Boolean(document);
            if (document && getLanguageMeta(document.language).id === document.language) {
              applyDocument(document.language, document.code ?? CODE_SNIPPETS[document.language]);
            }
          } else if (!hasRoomDocumentRef.current) {
            socket.emit(ACTIONS.SYNC_CODE, { code: codeRef.current, socketId });
          }
        });

        socket.on(ACTIONS.CODE_CHANGE, ({ code, language: incomingLanguage }) => {
          if (typeof code !== 'string') return;
          if (getLanguageMeta(incomingLanguage).id === incomingLanguage) {
            applyDocument(incomingLanguage, code);
          } else if (!hasRoomDocumentRef.current) {
            applyDocument(languageRef.current, code);
          }
        });

        socket.on(ACTIONS.DISCONNECTED, ({ socketId, username }) => {
          if (username) {
            toast(`${username} left the room`, { icon: null });
          }
          setClients((prev) => prev.filter((c) => c.socketId !== socketId));
        });
        if (socket.connected) join();
      } catch (err) {
        handleErrors(err);
      }
    };

    init();

    return () => {
      isMounted = false;
      const s = socketRef.current;
      if (s) {
        s.off(ACTIONS.JOINED);
        s.off(ACTIONS.CODE_CHANGE);
        s.off(ACTIONS.DISCONNECTED);
        s.off('connect');
        s.off('disconnect');
        s.off('connect_error');
        s.off('connect_failed');
        s.disconnect();
        socketRef.current = null;
      }
    };
  }, [roomId, currentUsername, navigate, applyDocument]);

  const runCode = useCallback(async () => {
    const executionId = ++executionIdRef.current;
    const documentLanguage = languageRef.current;
    const code = codeRef.current || '';
    if (!code.trim()) {
      setOutput('Write some code before running.');
      setOutputState('error');
      setExecMeta(null);
      if (isCompactRef.current && mobileViewRef.current === 'code') {
        setMobileView('output');
        setHasUnreadOutput(false);
      }
      return;
    }

    setOutputState('running');
    setExecMeta(null);
    if (isCompactRef.current && mobileViewRef.current === 'code') {
      setMobileView('output');
      setHasUnreadOutput(false);
    }
    const start = performance.now();

    try {
      const response = await executeCode(documentLanguage, code);
      if (executionId !== executionIdRef.current) return;
      const durationMs = Math.max(1, Math.round(performance.now() - start));

      if (response.data && response.data.run) {
        const { stdout, stderr, code: exitCode } = response.data.run;
        const hasError = Boolean(stderr) || (exitCode !== undefined && exitCode !== 0);
        const text = stdout && stderr ? `${stdout}\n${stderr}` : stderr || stdout || '';
        setOutput(text || 'Program finished with no output.');
        setOutputState(hasError ? 'error' : 'success');
        setExecMeta({
          durationMs,
          exitCode: exitCode !== undefined ? exitCode : hasError ? 1 : 0,
        });
        if (isCompactRef.current && mobileViewRef.current === 'code') {
          setHasUnreadOutput(true);
        }
      } else {
        setOutput('Unexpected response received from execution engine.');
        setOutputState('error');
        setExecMeta({ durationMs, exitCode: 1 });
      }
    } catch (error) {
      if (executionId !== executionIdRef.current) return;
      const durationMs = Math.max(1, Math.round(performance.now() - start));
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Unable to execute code right now.';
      setOutput(message);
      setOutputState('error');
      setExecMeta({ durationMs, exitCode: 1 });
      toast.error('Execution failed');
    }
  }, []);

  const downloadCode = useCallback(() => {
    const code = codeRef.current || '';
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = langMeta.fileName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${langMeta.fileName}`);
  }, [langMeta.fileName]);

  // Global keyboard shortcuts (Ctrl/Cmd + Enter to run, Ctrl/Cmd + S to download)
  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        runCode();
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        downloadCode();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [runCode, downloadCode]);

  // Drag splitter logic
  useEffect(() => {
    const handlePointerMove = (event) => {
      if (!isDraggingRef.current || !workbenchRef.current) return;
      const rect = workbenchRef.current.getBoundingClientRect();
      let ratio;
      if (effectiveSplitLayout === 'horizontal') {
        ratio = ((event.clientX - rect.left) / rect.width) * 100;
      } else {
        ratio = ((event.clientY - rect.top) / rect.height) * 100;
      }
      const clamped = Math.min(82, Math.max(22, ratio));
      setSplitRatio(clamped);
    };

    const handlePointerUp = () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        document.body.classList.remove('is-resizing', 'is-resizing-row');
        editorInstanceRef.current?.refresh();
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [effectiveSplitLayout]);

  const startDragging = (event) => {
    event.preventDefault();
    isDraggingRef.current = true;
    document.body.classList.add(
      effectiveSplitLayout === 'horizontal' ? 'is-resizing' : 'is-resizing-row'
    );
  };

  const handleSplitterKeyDown = (event) => {
    const step = 3;
    if (
      (effectiveSplitLayout === 'horizontal' && event.key === 'ArrowLeft') ||
      (effectiveSplitLayout === 'vertical' && event.key === 'ArrowUp')
    ) {
      event.preventDefault();
      setSplitRatio((prev) => Math.max(22, prev - step));
    } else if (
      (effectiveSplitLayout === 'horizontal' && event.key === 'ArrowRight') ||
      (effectiveSplitLayout === 'vertical' && event.key === 'ArrowDown')
    ) {
      event.preventDefault();
      setSplitRatio((prev) => Math.min(82, prev + step));
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setSplitRatio(DEFAULT_SPLIT_RATIO);
    }
  };

  const handleLanguageChange = (newLang) => {
    if (newLang === languageRef.current) return;
    const code = draftsRef.current.get(newLang) ?? CODE_SNIPPETS[newLang];
    const socket = socketRef.current;
    if (socket?.connected && hasRoomDocumentRef.current) {
      socket.emit(ACTIONS.CODE_CHANGE, { roomId, language: newLang, code, selectLanguage: true });
    } else {
      applyDocument(newLang, code);
    }
    const meta = getLanguageMeta(newLang);
    toast.success(`Switched to ${meta.label}`);
  };

  const publishCode = (code) => {
    const documentLanguage = languageRef.current;
    codeRef.current = code;
    draftsRef.current.set(documentLanguage, code);
    socketRef.current?.emit(ACTIONS.CODE_CHANGE, { roomId, language: documentLanguage, code });
  };

  const handleInsertSnippet = () => {
    const documentLanguage = languageRef.current;
    const snippet = CODE_SNIPPETS[documentLanguage];
    if (!snippet) return;
    if (editorInstanceRef.current) {
      applyDocument(documentLanguage, snippet);
      publishCode(snippet);
      toast.success(`Loaded ${langMeta.label} starter snippet`);
      if (typeof window !== 'undefined' && window.innerWidth <= 960) {
        setSidebarOpen(false);
      }
      if (isCompact && mobileView === 'output') {
        setMobileView('code');
      }
    }
  };

  const copyWithFeedback = async (value, setter, successMessage) => {
    try {
      await navigator.clipboard.writeText(value);
      setter(true);
      toast.success(successMessage);
      setTimeout(() => setter(false), 1800);
    } catch {
      toast.error('Could not copy to clipboard');
    }
  };

  const copyRoomId = () =>
    copyWithFeedback(roomId, setCopiedId, 'Room ID copied to clipboard');

  const copyInviteLink = () => {
    const url = `${window.location.origin}/?room=${encodeURIComponent(roomId)}`;
    return copyWithFeedback(url, setCopiedLink, 'Invite link copied');
  };

  const copyCode = () =>
    copyWithFeedback(codeRef.current || '', setCopiedCode, 'Code copied');

  const copyOutput = () =>
    copyWithFeedback(output || '', setCopiedOutput, 'Output copied');

  const leaveRoom = () => {
    navigate('/');
  };

  if (!location.state) {
    return <Navigate to={`/?room=${encodeURIComponent(roomId || '')}`} replace />;
  }

  const shortRoomId =
    roomId && roomId.length > 14
      ? `${roomId.slice(0, 8)}...${roomId.slice(-4)}`
      : roomId;

  const visibleAvatars = clients.slice(0, 4);
  const extraCount = Math.max(0, clients.length - visibleAvatars.length);

  const workbenchStyle = isCompact
    ? mobileView === 'split'
      ? { gridTemplateRows: `${splitRatio}% 8px minmax(0, 1fr)` }
      : undefined
    : effectiveSplitLayout === 'horizontal'
    ? { gridTemplateColumns: `${splitRatio}% 6px minmax(0, 1fr)` }
    : { gridTemplateRows: `${splitRatio}% 6px minmax(0, 1fr)` };

  const showEditorPane = !isCompact || mobileView !== 'output';
  const showConsolePane = !isCompact || mobileView !== 'code';
  const showSplitter = !isCompact || mobileView === 'split';

  return (
    <div className="ide-shell">
      {/* Top Command Bar */}
      <header className="ide-topbar">
        <div className="ide-topbar__left">
          <button
            type="button"
            className={`icon-btn ${sidebarOpen ? 'is-active' : ''}`}
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-expanded={sidebarOpen}
            title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          >
            <SidebarIcon size={16} />
          </button>

          <div className="ide-brand">
            <BrandMark size={24} />
            <span className="ide-brand__name">CodeCon</span>
          </div>

          <span className="ide-divider-v" aria-hidden="true" />

          <button
            type="button"
            className="room-chip"
            onClick={copyRoomId}
            title={`Copy room ID: ${roomId}`}
            aria-label={`Copy room ID ${roomId}`}
          >
            <code className="room-chip__id">{shortRoomId}</code>
            {copiedId ? (
              <CheckIcon size={12} className="text-success" />
            ) : (
              <CopyIcon size={12} />
            )}
          </button>

          <span
            className={`conn-indicator conn-indicator--${connectionStatus}`}
            role="status"
            aria-live="polite"
          >
            <span className="conn-dot" aria-hidden="true" />
            <span>
              {connectionStatus === 'connected'
                ? 'Synced'
                : connectionStatus === 'connecting'
                ? 'Connecting'
                : 'Offline'}
            </span>
          </span>
        </div>

        <div className="ide-topbar__center">
          <LanguagePicker value={language} onChange={handleLanguageChange} />
        </div>

        <div className="ide-topbar__right">
          {clients.length > 0 && (
            <button
              type="button"
              className="avatar-stack"
              onClick={() => setSidebarOpen(true)}
              aria-label={`${clients.length} collaborators in room. Open collaborator list`}
              title={`${clients.length} connected`}
            >
              {visibleAvatars.map((client) => {
                const palette = getAvatarStyle(client.username);
                return (
                  <span
                    key={client.socketId}
                    className="avatar-stack__item"
                    style={{
                      background: palette.bg,
                      color: palette.text,
                    }}
                    title={client.username}
                  >
                    {getInitials(client.username)}
                  </span>
                );
              })}
              {extraCount > 0 && (
                <span className="avatar-stack__more">+{extraCount}</span>
              )}
            </button>
          )}

          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
          >
            {theme === 'dark' ? <SunIcon size={15} /> : <MoonIcon size={15} />}
          </button>

          <button
            type="button"
            className="btn-run"
            onClick={runCode}
            disabled={outputState === 'running'}
            title="Run code (Ctrl+Enter)"
          >
            {outputState === 'running' ? (
              <LoaderIcon size={13} />
            ) : (
              <PlayIcon size={12} />
            )}
            <span>{outputState === 'running' ? 'Running' : 'Run'}</span>
          </button>

          <button
            type="button"
            className="btn-leave"
            onClick={leaveRoom}
            title="Leave workspace"
          >
            <LogOutIcon size={14} />
            <span className="btn-leave__text">Leave</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Area */}
      <div className="ide-body">
        {/* Sidebar Backdrop for narrow screens */}
        {sidebarOpen && (
          <div
            className="sidebar-backdrop"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Left Sidebar */}
        <aside
          className={`ide-sidebar ${sidebarOpen ? 'is-open' : 'is-closed'}`}
          aria-label="Workspace sidebar"
        >
          <div className="sidebar-section sidebar-section--grow cc-scroll">
            <div className="sidebar-section__header">
              <div className="sidebar-section__title">
                <UsersIcon size={13} />
                <h2>Collaborators</h2>
              </div>
              <span className="count-badge">{clients.length}</span>
            </div>

            {clients.length === 0 ? (
              <div className="sidebar-empty">
                <LoaderIcon size={15} />
                <span>Joining room...</span>
              </div>
            ) : (
              <ul className="clients-list">
                {clients.map((client) => (
                  <Client
                    key={client.socketId}
                    username={client.username}
                    isCurrentUser={client.username === currentUsername}
                  />
                ))}
              </ul>
            )}

            <div className="sidebar-divider" />

            <div className="sidebar-section__header">
              <div className="sidebar-section__title">
                <ShareIcon size={13} />
                <h2>Invite &amp; Share</h2>
              </div>
            </div>

            <div className="sidebar-actions">
              <div className="sidebar-room-id">
                <span className="sidebar-room-id__label">Room ID</span>
                <code className="sidebar-room-id__value" title={roomId}>
                  {roomId}
                </code>
              </div>
              <button
                type="button"
                className="sidebar-btn"
                onClick={copyRoomId}
              >
                {copiedId ? (
                  <CheckIcon size={14} className="text-accent" />
                ) : (
                  <CopyIcon size={14} />
                )}
                <span>{copiedId ? 'Room ID copied' : 'Copy Room ID'}</span>
              </button>
              <button
                type="button"
                className="sidebar-btn sidebar-btn--accent"
                onClick={copyInviteLink}
              >
                {copiedLink ? (
                  <CheckIcon size={14} />
                ) : (
                  <ShareIcon size={14} />
                )}
                <span>{copiedLink ? 'Invite link copied' : 'Copy Invite Link'}</span>
              </button>
            </div>

            <div className="sidebar-divider" />

            <div className="sidebar-section__header">
              <div className="sidebar-section__title">
                <FileCodeIcon size={13} />
                <h2>Editor</h2>
              </div>
            </div>

            <div className="prefs-list">
              <div className="pref-row">
                <span className="pref-label">Font size</span>
                <div className="stepper">
                  <button
                    type="button"
                    className="stepper__btn"
                    onClick={() => setFontSize((s) => Math.max(12, s - 1))}
                    aria-label="Decrease font size"
                    disabled={fontSize <= 12}
                  >
                    <MinusIcon size={12} />
                  </button>
                  <span className="stepper__value">{fontSize}px</span>
                  <button
                    type="button"
                    className="stepper__btn"
                    onClick={() => setFontSize((s) => Math.min(22, s + 1))}
                    aria-label="Increase font size"
                    disabled={fontSize >= 22}
                  >
                    <PlusIcon size={12} />
                  </button>
                </div>
              </div>

              <div className="pref-row">
                <span className="pref-label">Tab width</span>
                <div className="segmented" role="group" aria-label="Tab width">
                  <button
                    type="button"
                    className={`segmented__btn ${tabSize === 2 ? 'is-active' : ''}`}
                    onClick={() => setTabSize(2)}
                    aria-pressed={tabSize === 2}
                  >
                    2
                  </button>
                  <button
                    type="button"
                    className={`segmented__btn ${tabSize === 4 ? 'is-active' : ''}`}
                    onClick={() => setTabSize(4)}
                    aria-pressed={tabSize === 4}
                  >
                    4
                  </button>
                </div>
              </div>

              <button
                type="button"
                className={`pref-toggle ${wordWrap ? 'is-active' : ''}`}
                onClick={() => setWordWrap((w) => !w)}
                aria-pressed={wordWrap}
              >
                <span className="pref-toggle__left">
                  <WrapTextIcon size={14} />
                  <span>Word wrap</span>
                </span>
                <span className="switch-track" aria-hidden="true">
                  <span className="switch-thumb" />
                </span>
              </button>

              <button
                type="button"
                className="sidebar-btn"
                onClick={handleInsertSnippet}
              >
                <FileCodeIcon size={14} />
                <span>Load {langMeta.shortLabel} starter</span>
              </button>
            </div>
          </div>

          <div className="sidebar-footer">
            <div className="shortcut-row">
              <span>Run code</span>
              <kbd className="kbd">Ctrl+↵</kbd>
            </div>
            <div className="shortcut-row">
              <span>Toggle comment</span>
              <kbd className="kbd">Ctrl+/</kbd>
            </div>
            <div className="shortcut-row">
              <span>Download file</span>
              <kbd className="kbd">Ctrl+S</kbd>
            </div>
            <button
              type="button"
              className="sidebar-close-mobile"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              <XIcon size={14} />
              <span>Close panel</span>
            </button>
          </div>
        </aside>

        {/* Split Editor + Console Workbench */}
        <div className="ide-workbench-wrap">
          {isCompact && (
            <div
              className="mobile-view-tabs"
              role="tablist"
              aria-label="Workspace view"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobileView === 'code'}
                className={`mobile-view-tab ${mobileView === 'code' ? 'is-active' : ''}`}
                onClick={() => setMobileView('code')}
              >
                <FileCodeIcon size={13} />
                <span>Code</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileView === 'split'}
                className={`mobile-view-tab ${mobileView === 'split' ? 'is-active' : ''}`}
                onClick={() => setMobileView('split')}
              >
                <RowsIcon size={13} />
                <span>Split</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileView === 'output'}
                className={`mobile-view-tab ${mobileView === 'output' ? 'is-active' : ''}`}
                onClick={() => {
                  setMobileView('output');
                  setHasUnreadOutput(false);
                }}
              >
                <TerminalIcon size={13} />
                <span>Output</span>
                {hasUnreadOutput && (
                  <span
                    className={`mobile-view-tab__dot ${
                      outputState === 'error' ? 'is-error' : ''
                    }`}
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>
          )}

          <main
            ref={workbenchRef}
            className={`ide-workbench ide-workbench--${effectiveSplitLayout} ${
              isCompact ? `ide-workbench--mobile-${mobileView}` : ''
            }`}
            style={workbenchStyle}
          >
            {/* Code Editor Pane */}
            <section
              className={`pane pane--editor ${!showEditorPane ? 'is-hidden' : ''}`}
              aria-label="Code editor pane"
              hidden={!showEditorPane}
            >
            <div className="pane-header">
              <div className="editor-tab">
                <LanguageBadge lang={langMeta} size="xs" />
                <span className="editor-tab__name">{langMeta.fileName}</span>
                <span className="editor-tab__dot" aria-hidden="true" />
              </div>
              <div className="pane-header__actions">
                <button
                  type="button"
                  className="pane-action-btn"
                  onClick={handleInsertSnippet}
                  title={`Load ${langMeta.label} starter snippet`}
                  aria-label={`Load ${langMeta.label} starter snippet`}
                >
                  <FileCodeIcon size={13} />
                  <span>Starter</span>
                </button>
                <button
                  type="button"
                  className="pane-action-btn"
                  onClick={copyCode}
                  title="Copy source code"
                  aria-label="Copy source code"
                >
                  {copiedCode ? (
                    <CheckIcon size={13} className="text-accent" />
                  ) : (
                    <CopyIcon size={13} />
                  )}
                </button>
                <button
                  type="button"
                  className="pane-action-btn"
                  onClick={downloadCode}
                  title={`Download ${langMeta.fileName} (Ctrl+S)`}
                  aria-label={`Download ${langMeta.fileName}`}
                >
                  <DownloadIcon size={13} />
                </button>
              </div>
            </div>

            <div className="pane-content pane-content--editor">
              <Editor
                roomId={roomId}
                language={language}
                initialCode={codeRef.current}
                fontSize={fontSize}
                wordWrap={wordWrap}
                tabSize={tabSize}
                onCodeChange={publishCode}
                onCursorChange={setCursorInfo}
                onEditorReady={(cm) => {
                  editorInstanceRef.current = cm;
                }}
              />
            </div>
          </section>

          {/* Resizable Splitter Handle */}
          {showSplitter && (
            /* eslint-disable-next-line jsx-a11y/role-supports-aria-props */
            <div
              role="separator"
              tabIndex={0}
              aria-orientation={
                effectiveSplitLayout === 'horizontal' ? 'vertical' : 'horizontal'
              }
              aria-label="Resize editor and output panes"
              aria-valuenow={Math.round(splitRatio)}
              aria-valuemin={22}
              aria-valuemax={82}
              className={`splitter splitter--${effectiveSplitLayout}`}
              onPointerDown={startDragging}
              onDoubleClick={() => setSplitRatio(DEFAULT_SPLIT_RATIO)}
              onKeyDown={handleSplitterKeyDown}
              title="Drag to resize · Double-click to reset"
            >
              <span className="splitter__grip" aria-hidden="true" />
            </div>
          )}

          {/* Output Console Pane */}
          <section
            className={`pane pane--console ${!showConsolePane ? 'is-hidden' : ''}`}
            aria-label="Output console"
            hidden={!showConsolePane}
          >
            <div className="pane-header">
              <div className="console-title">
                <TerminalIcon size={14} />
                <span>Output</span>
                {outputState === 'running' && (
                  <span className="exec-badge exec-badge--running">
                    <LoaderIcon size={11} />
                    <span>Running</span>
                  </span>
                )}
                {outputState === 'success' && (
                  <span className="exec-badge exec-badge--success">
                    <CheckCircleIcon size={11} />
                    <span>Success</span>
                  </span>
                )}
                {outputState === 'error' && (
                  <span className="exec-badge exec-badge--error">
                    <AlertCircleIcon size={11} />
                    <span>Error</span>
                  </span>
                )}
                {execMeta && outputState !== 'running' && (
                  <span className="exec-meta">
                    <ClockIcon size={11} />
                    <span>{execMeta.durationMs}ms</span>
                    {execMeta.exitCode !== undefined && (
                      <span>· exit {execMeta.exitCode}</span>
                    )}
                  </span>
                )}
              </div>

              <div className="pane-header__actions">
                {!isCompact && (
                  <button
                    type="button"
                    className="pane-action-btn"
                    onClick={() =>
                      setSplitLayout((prev) =>
                        prev === 'horizontal' ? 'vertical' : 'horizontal'
                      )
                    }
                    title={
                      splitLayout === 'horizontal'
                        ? 'Move output below editor'
                        : 'Move output beside editor'
                    }
                    aria-label={
                      splitLayout === 'horizontal'
                        ? 'Switch to stacked layout'
                        : 'Switch to side-by-side layout'
                    }
                  >
                    {splitLayout === 'horizontal' ? (
                      <RowsIcon size={13} />
                    ) : (
                      <ColumnsIcon size={13} />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  className="pane-action-btn"
                  onClick={copyOutput}
                  disabled={!output}
                  title="Copy output"
                  aria-label="Copy console output"
                >
                  {copiedOutput ? (
                    <CheckIcon size={13} className="text-accent" />
                  ) : (
                    <CopyIcon size={13} />
                  )}
                </button>
                <button
                  type="button"
                  className="pane-action-btn"
                  onClick={clearOutput}
                  disabled={!output && outputState === 'idle'}
                  title="Clear console"
                  aria-label="Clear console output"
                >
                  <TrashIcon size={13} />
                </button>
              </div>
            </div>

            <div className="pane-content pane-content--console cc-scroll">
              {outputState === 'idle' && !output && (
                <div className="console-empty">
                  <div className="console-empty__icon">
                    <TerminalIcon size={22} />
                  </div>
                  <h3>Ready to execute</h3>
                  <p>
                    Run your {langMeta.label} code to view stdout and error
                    diagnostics here.
                  </p>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={runCode}
                  >
                    <PlayIcon size={12} />
                    <span>Run {langMeta.fileName}</span>
                    <kbd className="kbd">Ctrl+↵</kbd>
                  </button>
                </div>
              )}

              {outputState === 'running' && (
                <div className="console-running" role="status" aria-live="polite">
                  <LoaderIcon size={18} />
                  <span>Executing on {langMeta.runtime} {langMeta.version}...</span>
                </div>
              )}

              {output && outputState !== 'running' && (
                <pre
                  className={`console-output ${
                    outputState === 'error' ? 'console-output--error' : ''
                  }`}
                >
                  {output}
                </pre>
              )}
            </div>
          </section>
        </main>
        </div>
      </div>

      {/* Bottom IDE Status Bar */}
      <footer className="ide-statusbar">
        <div className="statusbar__group">
          <span className="statusbar__item">
            <span
              className={`statusbar__dot statusbar__dot--${connectionStatus}`}
              aria-hidden="true"
            />
            <span>
              {connectionStatus === 'connected'
                ? 'Synced'
                : connectionStatus === 'connecting'
                ? 'Connecting...'
                : 'Disconnected'}
            </span>
          </span>
          <span className="statusbar__sep" aria-hidden="true" />
          <span className="statusbar__item statusbar__item--mono">
            {clients.length} {clients.length === 1 ? 'peer' : 'peers'}
          </span>
        </div>

        <div className="statusbar__group">
          <span className="statusbar__item statusbar__item--mono">
            Ln {cursorInfo.line}, Col {cursorInfo.ch}
            {cursorInfo.selectedLength > 0
              ? ` (${cursorInfo.selectedLength} sel)`
              : ''}
          </span>
          <span className="statusbar__sep" aria-hidden="true" />
          <span className="statusbar__item">Spaces: {tabSize}</span>
          <span className="statusbar__sep" aria-hidden="true" />
          <span className="statusbar__item statusbar__hide-sm">UTF-8</span>
          <span className="statusbar__sep statusbar__hide-sm" aria-hidden="true" />
          <span className="statusbar__item statusbar__hide-sm">
            {langMeta.label} · {langMeta.runtime} {langMeta.version}
          </span>
        </div>
      </footer>
    </div>
  );
};

const EditorPage = () => {
  const { roomId } = useParams();
  return <RoomEditor key={roomId} roomId={roomId} />;
};

export default EditorPage;

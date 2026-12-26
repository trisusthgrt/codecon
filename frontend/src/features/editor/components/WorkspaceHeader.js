import { useTheme } from '../../../app/ThemeContext';
import LanguagePicker from '../../languages/LanguagePicker';
import { getAvatarStyle, getInitials } from '../../../shared/ui/avatar';
import { BrandMark, CheckIcon, CopyIcon, LoaderIcon, LogOutIcon, MoonIcon, PlayIcon, SidebarIcon, SunIcon } from '../../../shared/ui/Icons';

export default function WorkspaceHeader({
  roomId,
  language,
  connectionStatus,
  clients,
  sidebarOpen,
  copiedId,
  isRunning,
  onToggleSidebar,
  onOpenSidebar,
  onCopyRoomId,
  onLanguageChange,
  onRun,
  onLeave,
}) {
  const { theme, toggleTheme } = useTheme();
  const shortRoomId = roomId.length > 14
    ? roomId.slice(0, 8) + "..." + roomId.slice(-4)
    : roomId;
  const visibleAvatars = clients.slice(0, 4);
  const extraCount = Math.max(0, clients.length - visibleAvatars.length);

  return (
    <header className="ide-topbar">
      <div className="ide-topbar__left">
        <button
          type="button"
          className={`icon-btn ${sidebarOpen ? 'is-active' : ''}`}
          onClick={onToggleSidebar}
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
          onClick={onCopyRoomId}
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
        <LanguagePicker value={language} onChange={onLanguageChange} />
      </div>

      <div className="ide-topbar__right">
        {clients.length > 0 && (
          <button
            type="button"
            className="avatar-stack"
            onClick={onOpenSidebar}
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
          <span key={theme} className="theme-icon-swap">
            {theme === 'dark' ? <SunIcon size={15} /> : <MoonIcon size={15} />}
          </span>
        </button>

        <button
          type="button"
          className="btn-run"
          onClick={onRun}
          disabled={isRunning}
          title="Run code (Ctrl+Enter)"
        >
          {isRunning ? (
            <LoaderIcon size={13} />
          ) : (
            <PlayIcon size={12} />
          )}
          <span>{isRunning ? 'Running' : 'Run'}</span>
        </button>

        <button
          type="button"
          className="btn-leave"
          onClick={onLeave}
          title="Leave workspace"
        >
          <LogOutIcon size={14} />
          <span className="btn-leave__text">Leave</span>
        </button>
      </div>
    </header>
  );
}

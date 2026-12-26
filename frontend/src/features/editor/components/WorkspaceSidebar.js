import Collaborator from './Collaborator';
import { CheckIcon, CopyIcon, FileCodeIcon, LoaderIcon, MinusIcon, PlusIcon, ShareIcon, UsersIcon, WrapTextIcon, XIcon } from '../../../shared/ui/Icons';

export default function WorkspaceSidebar({
  roomId,
  currentUsername,
  clients,
  sidebarOpen,
  copiedId,
  copiedLink,
  langMeta,
  fontSize,
  tabSize,
  wordWrap,
  setFontSize,
  setTabSize,
  setWordWrap,
  onClose,
  onCopyRoomId,
  onCopyInviteLink,
  onLoadStarter,
}) {
  return (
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
              <Collaborator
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
            onClick={onCopyRoomId}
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
            onClick={onCopyInviteLink}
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
            onClick={onLoadStarter}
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
          onClick={onClose}
          aria-label="Close sidebar"
        >
          <XIcon size={14} />
          <span>Close panel</span>
        </button>
      </div>
    </aside>
  );
}

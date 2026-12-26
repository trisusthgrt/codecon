export default function WorkspaceStatusBar({
  connectionStatus,
  peerCount,
  cursorInfo,
  tabSize,
  langMeta,
}) {
  return (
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
          {peerCount} {peerCount === 1 ? 'peer' : 'peers'}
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
  );
}

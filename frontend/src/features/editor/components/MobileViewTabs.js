import { FileCodeIcon, RowsIcon, TerminalIcon } from '../../../shared/ui/Icons';

export default function MobileViewTabs({
  mobileView,
  hasUnreadOutput,
  outputState,
  onChange,
}) {
  return (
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
        onClick={() => onChange('code')}
      >
        <FileCodeIcon size={13} />
        <span>Code</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mobileView === 'split'}
        className={`mobile-view-tab ${mobileView === 'split' ? 'is-active' : ''}`}
        onClick={() => onChange('split')}
      >
        <RowsIcon size={13} />
        <span>Split</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mobileView === 'output'}
        className={`mobile-view-tab ${mobileView === 'output' ? 'is-active' : ''}`}
        onClick={() => onChange('output')}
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
  );
}

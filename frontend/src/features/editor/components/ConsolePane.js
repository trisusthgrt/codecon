import { AlertCircleIcon, CheckCircleIcon, CheckIcon, ClockIcon, ColumnsIcon, CopyIcon, LoaderIcon, PlayIcon, RowsIcon, TerminalIcon, TrashIcon } from '../../../shared/ui/Icons';

export default function ConsolePane({
  langMeta,
  execution,
  hidden,
  isCompact,
  splitLayout,
  copiedOutput,
  onToggleLayout,
  onCopyOutput,
  onClearOutput,
  onRun,
}) {
  const { output, outputState, execMeta } = execution;

  return (
    <section
      className={`pane pane--console ${hidden ? 'is-hidden' : ''}`}
      aria-label="Output console"
      hidden={hidden}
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
              onClick={onToggleLayout}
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
            onClick={onCopyOutput}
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
            onClick={onClearOutput}
            disabled={!output && outputState === 'idle'}
            title="Clear console"
            aria-label="Clear console output"
          >
            <TrashIcon size={13} />
          </button>
        </div>
      </div>

      <div className="pane-content pane-content--console cc-scroll">
        {outputState === 'running' && (
          <div className="console-progress-track" aria-hidden="true">
            <div className="console-progress-bar" />
          </div>
        )}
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
              onClick={onRun}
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
  );
}

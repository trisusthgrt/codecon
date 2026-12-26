import CodeEditor from './CodeEditor';
import { CheckIcon, CopyIcon, DownloadIcon, FileCodeIcon, LanguageBadge } from '../../../shared/ui/Icons';

export default function EditorPane({
  roomId,
  langMeta,
  initialCode,
  hidden,
  fontSize,
  wordWrap,
  tabSize,
  copiedCode,
  onCodeChange,
  onCursorChange,
  onEditorReady,
  onCopyCode,
  onDownloadCode,
  onLoadStarter,
}) {
  return (
    <section
      className={`pane pane--editor ${hidden ? 'is-hidden' : ''}`}
      aria-label="Code editor pane"
      hidden={hidden}
    >
      <div className="pane-header">
        <div key={langMeta.id} className="editor-tab">
          <LanguageBadge lang={langMeta} size="xs" />
          <span className="editor-tab__name">{langMeta.fileName}</span>
          <span className="editor-tab__dot" aria-hidden="true" />
        </div>
        <div className="pane-header__actions">
          <button
            type="button"
            className="pane-action-btn"
            onClick={onLoadStarter}
            title={`Load ${langMeta.label} starter snippet`}
            aria-label={`Load ${langMeta.label} starter snippet`}
          >
            <FileCodeIcon size={13} />
            <span>Starter</span>
          </button>
          <button
            type="button"
            className="pane-action-btn"
            onClick={onCopyCode}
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
            onClick={onDownloadCode}
            title={`Download ${langMeta.fileName} (Ctrl+S)`}
            aria-label={`Download ${langMeta.fileName}`}
          >
            <DownloadIcon size={13} />
          </button>
        </div>
      </div>

      <div className="pane-content pane-content--editor">
        <CodeEditor
          roomId={roomId}
          language={langMeta.id}
          initialCode={initialCode}
          fontSize={fontSize}
          wordWrap={wordWrap}
          tabSize={tabSize}
          onCodeChange={onCodeChange}
          onCursorChange={onCursorChange}
          onEditorReady={onEditorReady}
        />
      </div>
    </section>
  );
}

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useClipboardFeedback } from '../../shared/ui/useClipboardFeedback';
import { useCodeExecution } from '../execution/useCodeExecution';
import { getLanguageMeta } from '../languages/catalog';
import { saveRecentRoom } from '../rooms/recentRooms';
import ConsolePane from './components/ConsolePane';
import EditorPane from './components/EditorPane';
import MobileViewTabs from './components/MobileViewTabs';
import WorkspaceHeader from './components/WorkspaceHeader';
import WorkspaceSidebar from './components/WorkspaceSidebar';
import WorkspaceStatusBar from './components/WorkspaceStatusBar';
import { useRoomDocument } from './hooks/useRoomDocument';
import { useWorkspaceLayout } from './hooks/useWorkspaceLayout';

function RoomEditor({ roomId, username, initialLanguage }) {
  const navigate = useNavigate();
  const { execution, run, clearOutput } = useCodeExecution();
  const handleConnectionError = useCallback((error) => {
    console.error('Socket error:', error);
    toast.error('Connection failed. Please try again.');
    navigate('/');
  }, [navigate]);

  const {
    language, clients, connectionStatus, languageRef, codeRef, editorRef,
    selectLanguage, publishCode, loadStarter, attachEditor,
  } = useRoomDocument({
    roomId,
    username,
    initialLanguage,
    onLanguageChange: clearOutput,
    onConnectionError: handleConnectionError,
  });
  const layout = useWorkspaceLayout(editorRef);
  const { showOutputForRun, markOutputUnread } = layout;
  const [fontSize, setFontSize] = useState(14);
  const [wordWrap, setWordWrap] = useState(false);
  const [tabSize, setTabSize] = useState(2);
  const [cursorInfo, setCursorInfo] = useState({ line: 1, ch: 1, selectedLength: 0 });
  const [copiedId, copyId] = useClipboardFeedback();
  const [copiedLink, copyLink] = useClipboardFeedback();
  const [copiedCode, copySource] = useClipboardFeedback();
  const [copiedOutput, copyConsole] = useClipboardFeedback();

  const langMeta = getLanguageMeta(language);

  useEffect(() => {
    document.title = `${langMeta.fileName} — CodeCon`;
  }, [langMeta.fileName]);

  useEffect(() => {
    saveRecentRoom(roomId, language);
  }, [roomId, language]);

  const runCode = useCallback(async () => {
    showOutputForRun();
    if (await run(languageRef.current, codeRef.current)) markOutputUnread();
  }, [codeRef, languageRef, markOutputUnread, run, showOutputForRun]);

  const downloadCode = useCallback(() => {
    const blob = new Blob([codeRef.current], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = langMeta.fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${langMeta.fileName}`);
  }, [codeRef, langMeta.fileName]);

  useEffect(() => {
    const handleShortcut = (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        runCode();
      } else if (event.key.toLowerCase() === 's') {
        event.preventDefault();
        downloadCode();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [runCode, downloadCode]);

  const insertStarter = () => {
    if (!loadStarter()) return;
    toast.success(`Loaded ${langMeta.label} starter snippet`);
    if (window.innerWidth <= 960) layout.setSidebarOpen(false);
    if (layout.isCompact && layout.mobileView === 'output') layout.changeMobileView('code');
  };

  const copyRoomId = () => copyId(roomId, 'Room ID copied to clipboard');
  const copyInviteLink = () => copyLink(
    `${window.location.origin}/?room=${encodeURIComponent(roomId)}`,
    'Invite link copied'
  );
  const closeSidebar = () => layout.setSidebarOpen(false);

  const { workbenchClass, workbenchStyle } = layout;

  return (
    <div className="ide-shell">
      <WorkspaceHeader
        roomId={roomId}
        language={language}
        connectionStatus={connectionStatus}
        clients={clients}
        sidebarOpen={layout.sidebarOpen}
        copiedId={copiedId}
        isRunning={execution.outputState === 'running'}
        onToggleSidebar={() => layout.setSidebarOpen((open) => !open)}
        onOpenSidebar={() => layout.setSidebarOpen(true)}
        onCopyRoomId={copyRoomId}
        onLanguageChange={selectLanguage}
        onRun={runCode}
        onLeave={() => navigate('/')}
      />

      <div className="ide-body">
        {layout.sidebarOpen && (
          <div className="sidebar-backdrop" onClick={closeSidebar} aria-hidden="true" />
        )}
        <WorkspaceSidebar
          roomId={roomId}
          currentUsername={username}
          clients={clients}
          sidebarOpen={layout.sidebarOpen}
          copiedId={copiedId}
          copiedLink={copiedLink}
          langMeta={langMeta}
          fontSize={fontSize}
          tabSize={tabSize}
          wordWrap={wordWrap}
          setFontSize={setFontSize}
          setTabSize={setTabSize}
          setWordWrap={setWordWrap}
          onClose={closeSidebar}
          onCopyRoomId={copyRoomId}
          onCopyInviteLink={copyInviteLink}
          onLoadStarter={insertStarter}
        />

        <div className="ide-workbench-wrap">
          {layout.isCompact && (
            <MobileViewTabs
              mobileView={layout.mobileView}
              hasUnreadOutput={layout.hasUnreadOutput}
              outputState={execution.outputState}
              onChange={layout.changeMobileView}
            />
          )}

          <main ref={layout.workbenchRef} className={workbenchClass} style={workbenchStyle}>
            <EditorPane
              roomId={roomId}
              langMeta={langMeta}
              initialCode={codeRef.current}
              hidden={layout.isCompact && layout.mobileView === 'output'}
              fontSize={fontSize}
              wordWrap={wordWrap}
              tabSize={tabSize}
              copiedCode={copiedCode}
              onCodeChange={publishCode}
              onCursorChange={setCursorInfo}
              onEditorReady={attachEditor}
              onCopyCode={() => copySource(codeRef.current, 'Code copied')}
              onDownloadCode={downloadCode}
              onLoadStarter={insertStarter}
            />

            {(!layout.isCompact || layout.mobileView === 'split') && (
              /* eslint-disable-next-line jsx-a11y/role-supports-aria-props */
              <div
                role="separator"
                tabIndex={0}
                aria-orientation={layout.effectiveSplitLayout === 'horizontal' ? 'vertical' : 'horizontal'}
                aria-label="Resize editor and output panes"
                aria-valuenow={Math.round(layout.splitRatio)}
                aria-valuemin={22}
                aria-valuemax={82}
                className={`splitter splitter--${layout.effectiveSplitLayout}`}
                onPointerDown={layout.startDragging}
                onDoubleClick={layout.resetSplitRatio}
                onKeyDown={layout.handleSplitterKeyDown}
                title="Drag to resize or double-click to reset"
              >
                <span className="splitter__grip" aria-hidden="true" />
              </div>
            )}

            <ConsolePane
              langMeta={langMeta}
              execution={execution}
              hidden={layout.isCompact && layout.mobileView === 'code'}
              isCompact={layout.isCompact}
              splitLayout={layout.splitLayout}
              copiedOutput={copiedOutput}
              onToggleLayout={layout.toggleSplitLayout}
              onCopyOutput={() => copyConsole(execution.output, 'Output copied')}
              onClearOutput={clearOutput}
              onRun={runCode}
            />
          </main>
        </div>
      </div>

      <WorkspaceStatusBar
        connectionStatus={connectionStatus}
        peerCount={clients.length}
        cursorInfo={cursorInfo}
        tabSize={tabSize}
        langMeta={langMeta}
      />
    </div>
  );
}

export default function EditorPage() {
  const { roomId } = useParams();
  const { state } = useLocation();
  const username = state?.username;
  if (!username) return <Navigate to={`/?room=${encodeURIComponent(roomId)}`} replace />;

  return (
    <RoomEditor
      key={roomId}
      roomId={roomId}
      username={username}
      initialLanguage={getLanguageMeta(state.language).id}
    />
  );
}

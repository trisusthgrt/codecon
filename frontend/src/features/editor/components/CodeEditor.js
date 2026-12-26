import React, { useEffect, useRef } from 'react';
import Codemirror from 'codemirror';
import 'codemirror/lib/codemirror.css';
import 'codemirror/theme/dracula.css';
import 'codemirror/mode/javascript/javascript';
import 'codemirror/mode/python/python';
import 'codemirror/mode/clike/clike';
import 'codemirror/mode/go/go';
import 'codemirror/mode/rust/rust';
import 'codemirror/mode/sql/sql';
import 'codemirror/mode/xml/xml';
import 'codemirror/mode/css/css';
import 'codemirror/mode/htmlmixed/htmlmixed';
import 'codemirror/mode/php/php';
import 'codemirror/addon/edit/closetag';
import 'codemirror/addon/edit/closebrackets';
import 'codemirror/addon/edit/matchbrackets';
import 'codemirror/addon/selection/active-line';
import 'codemirror/addon/comment/comment';
import { getLanguageMeta } from '../../languages/catalog';

const CodeEditor = ({
  roomId,
  language,
  initialCode,
  fontSize = 14,
  wordWrap = false,
  tabSize = 2,
  onCodeChange,
  onCursorChange,
  onEditorReady,
}) => {
  const textareaRef = useRef(null);
  const editorRef = useRef(null);
  const onCodeChangeRef = useRef(onCodeChange);
  const onCursorChangeRef = useRef(onCursorChange);
  const onEditorReadyRef = useRef(onEditorReady);

  onCodeChangeRef.current = onCodeChange;
  onCursorChangeRef.current = onCursorChange;
  onEditorReadyRef.current = onEditorReady;

  // Initialize CodeMirror instance once per room mount
  useEffect(() => {
    if (!textareaRef.current) return undefined;

    const langMeta = getLanguageMeta(language);
    const cm = Codemirror.fromTextArea(textareaRef.current, {
      mode: langMeta.cmMode,
      theme: 'dracula',
      autoCloseTags: true,
      autoCloseBrackets: true,
      matchBrackets: true,
      styleActiveLine: true,
      lineNumbers: true,
      lineWrapping: wordWrap,
      indentUnit: tabSize,
      tabSize,
      indentWithTabs: false,
      extraKeys: {
        'Ctrl-/': 'toggleComment',
        'Cmd-/': 'toggleComment',
      },
    });

    editorRef.current = cm;

    cm.setValue(initialCode ?? '');

    cm.on('change', (instance, { origin }) => {
      if (origin !== 'setValue') onCodeChangeRef.current?.(instance.getValue());
    });

    cm.on('cursorActivity', (instance) => {
      const cursor = instance.getCursor();
      const selection = instance.getSelection();
      onCursorChangeRef.current?.({
        line: cursor.line + 1,
        ch: cursor.ch + 1,
        selectedLength: selection ? selection.length : 0,
      });
    });

    onEditorReadyRef.current?.(cm);

    // Ensure CodeMirror measures properly after initial layout paint and container resizes
    const raf = requestAnimationFrame(() => cm.refresh());
    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined' && textareaRef.current.parentElement) {
      resizeObserver = new ResizeObserver(() => {
        cm.refresh();
      });
      resizeObserver.observe(textareaRef.current.parentElement);
    }

    return () => {
      cancelAnimationFrame(raf);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      onEditorReadyRef.current?.(null);
      cm.toTextArea();
      editorRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  // Update language syntax mode dynamically
  useEffect(() => {
    if (!editorRef.current) return;
    const langMeta = getLanguageMeta(language);
    editorRef.current.setOption('mode', langMeta.cmMode);
  }, [language]);

  // Update editor display preferences dynamically
  useEffect(() => {
    if (!editorRef.current) return;
    editorRef.current.setOption('lineWrapping', wordWrap);
  }, [wordWrap]);

  useEffect(() => {
    if (!editorRef.current) return;
    editorRef.current.setOption('tabSize', tabSize);
    editorRef.current.setOption('indentUnit', tabSize);
  }, [tabSize]);

  useEffect(() => {
    if (!editorRef.current) return;
    editorRef.current.getWrapperElement().style.fontSize = `${fontSize}px`;
    editorRef.current.refresh();
  }, [fontSize]);

  return (
    <div className="cm-host">
      <textarea ref={textareaRef} aria-label="Code editor" />
    </div>
  );
};

export default CodeEditor;

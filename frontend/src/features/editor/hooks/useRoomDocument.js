import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { CODE_SNIPPETS, getLanguageMeta } from '../../languages/catalog';
import ROOM_EVENTS from '../../rooms/events';
import { createRoomSocket } from '../../rooms/socket';

export function useRoomDocument({ roomId, username, initialLanguage, onLanguageChange, onConnectionError }) {
  const [language, setLanguage] = useState(initialLanguage);
  const [clients, setClients] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const socketRef = useRef(null);
  const hasRoomDocumentRef = useRef(false);
  const languageRef = useRef(initialLanguage);
  const initialCode = CODE_SNIPPETS[initialLanguage];
  const codeRef = useRef(initialCode);
  const draftsRef = useRef(new Map([[initialLanguage, initialCode]]));
  const editorRef = useRef(null);

  const applyDocument = useCallback((nextLanguage, code) => {
    const languageChanged = languageRef.current !== nextLanguage;
    languageRef.current = nextLanguage;
    codeRef.current = code;
    draftsRef.current.set(nextLanguage, code);
    if (languageChanged) {
      setLanguage(nextLanguage);
      onLanguageChange();
    }

    const editor = editorRef.current;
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
  }, [onLanguageChange]);

  useEffect(() => {
    if (!username) return undefined;
    const socket = createRoomSocket();
    let hadConnected = false;
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit(ROOM_EVENTS.JOIN, {
        roomId,
        username,
        language: languageRef.current,
        code: codeRef.current,
      });
    });
    socket.on('disconnect', () => setConnectionStatus('offline'));
    socket.on('connect_error', (error) => {
      setConnectionStatus('offline');
      if (!hadConnected) onConnectionError(error);
    });

    socket.on(ROOM_EVENTS.JOINED, ({ clients: roomClients, username: joinedUser, socketId, document }) => {
      if (joinedUser && socketId !== socket.id) toast.success(`${joinedUser} joined the room`);
      setClients(roomClients);
      setConnectionStatus('connected');
      if (socketId === socket.id) {
        hadConnected = true;
        hasRoomDocumentRef.current = Boolean(document);
        if (document && getLanguageMeta(document.language).id === document.language) {
          applyDocument(document.language, document.code ?? CODE_SNIPPETS[document.language]);
        }
      } else if (!hasRoomDocumentRef.current) {
        socket.emit(ROOM_EVENTS.SYNC_CODE, { code: codeRef.current, socketId });
      }
    });

    socket.on(ROOM_EVENTS.CODE_CHANGE, ({ code, language: incomingLanguage }) => {
      if (typeof code !== 'string') return;
      if (getLanguageMeta(incomingLanguage).id === incomingLanguage) {
        applyDocument(incomingLanguage, code);
      } else if (!hasRoomDocumentRef.current) {
        applyDocument(languageRef.current, code);
      }
    });

    socket.on(ROOM_EVENTS.DISCONNECTED, ({ socketId, username: departedUser }) => {
      if (departedUser) toast(`${departedUser} left the room`, { icon: null });
      setClients((previous) => previous.filter((client) => client.socketId !== socketId));
    });

    socket.connect();
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      hasRoomDocumentRef.current = false;
    };
  }, [roomId, username, applyDocument, onConnectionError]);

  const selectLanguage = (nextLanguage) => {
    if (nextLanguage === languageRef.current) return;
    const code = draftsRef.current.get(nextLanguage) ?? CODE_SNIPPETS[nextLanguage];
    const socket = socketRef.current;
    if (socket?.connected && hasRoomDocumentRef.current) {
      socket.emit(ROOM_EVENTS.CODE_CHANGE, { roomId, language: nextLanguage, code, selectLanguage: true });
    } else {
      applyDocument(nextLanguage, code);
    }
    toast.success(`Switched to ${getLanguageMeta(nextLanguage).label}`);
  };

  const publishCode = (code) => {
    const documentLanguage = languageRef.current;
    codeRef.current = code;
    draftsRef.current.set(documentLanguage, code);
    socketRef.current?.emit(ROOM_EVENTS.CODE_CHANGE, { roomId, language: documentLanguage, code });
  };

  const loadStarter = () => {
    const documentLanguage = languageRef.current;
    const snippet = CODE_SNIPPETS[documentLanguage];
    if (!editorRef.current || !snippet) return false;
    applyDocument(documentLanguage, snippet);
    publishCode(snippet);
    return true;
  };

  const attachEditor = useCallback((editor) => {
    editorRef.current = editor;
  }, []);

  return {
    language, clients, connectionStatus, languageRef, codeRef, editorRef,
    selectLanguage, publishCode, loadStarter, attachEditor,
  };
}

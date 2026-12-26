import { useCallback, useEffect, useRef, useState } from 'react';

const DEFAULT_SPLIT_RATIO = 62;
const clampRatio = (ratio) => Math.min(82, Math.max(22, ratio));

export function useWorkspaceLayout(editorRef) {
  const [isCompact, setIsCompact] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 720);
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window !== 'undefined' && window.innerWidth > 960);
  const [splitLayout, setSplitLayout] = useState('horizontal');
  const [splitRatio, setSplitRatio] = useState(DEFAULT_SPLIT_RATIO);
  const [mobileView, setMobileView] = useState('code');
  const [hasUnreadOutput, setHasUnreadOutput] = useState(false);
  const mobileLayoutRef = useRef({ isCompact, mobileView });
  const isDraggingRef = useRef(false);
  const workbenchRef = useRef(null);
  mobileLayoutRef.current = { isCompact, mobileView };

  const effectiveSplitLayout = isCompact ? 'vertical' : splitLayout;

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const compactQuery = window.matchMedia('(max-width: 720px)');
    const sidebarQuery = window.matchMedia('(max-width: 960px)');
    const updateCompact = (event) => setIsCompact(event.matches);
    const updateSidebar = (event) => setSidebarOpen(!event.matches);
    setIsCompact(compactQuery.matches);

    if (compactQuery.addEventListener) {
      compactQuery.addEventListener('change', updateCompact);
      sidebarQuery.addEventListener('change', updateSidebar);
      return () => {
        compactQuery.removeEventListener('change', updateCompact);
        sidebarQuery.removeEventListener('change', updateSidebar);
      };
    }

    compactQuery.addListener(updateCompact);
    sidebarQuery.addListener(updateSidebar);
    return () => {
      compactQuery.removeListener(updateCompact);
      sidebarQuery.removeListener(updateSidebar);
    };
  }, []);

  useEffect(() => {
    const handlePointerMove = (event) => {
      if (!isDraggingRef.current || !workbenchRef.current) return;
      const rect = workbenchRef.current.getBoundingClientRect();
      const ratio = effectiveSplitLayout === 'horizontal'
        ? (event.clientX - rect.left) / rect.width
        : (event.clientY - rect.top) / rect.height;
      if (Number.isFinite(ratio)) setSplitRatio(clampRatio(ratio * 100));
    };

    const endDrag = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      document.body.classList.remove('is-resizing', 'is-resizing-row');
      editorRef.current?.refresh();
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      endDrag();
    };
  }, [editorRef, effectiveSplitLayout]);

  const startDragging = (event) => {
    event.preventDefault();
    isDraggingRef.current = true;
    document.body.classList.add(effectiveSplitLayout === 'horizontal' ? 'is-resizing' : 'is-resizing-row');
  };

  const resetSplitRatio = () => setSplitRatio(DEFAULT_SPLIT_RATIO);

  const handleSplitterKeyDown = (event) => {
    const horizontal = effectiveSplitLayout === 'horizontal';
    if (event.key === (horizontal ? 'ArrowLeft' : 'ArrowUp')) {
      event.preventDefault();
      setSplitRatio((previous) => clampRatio(previous - 3));
    } else if (event.key === (horizontal ? 'ArrowRight' : 'ArrowDown')) {
      event.preventDefault();
      setSplitRatio((previous) => clampRatio(previous + 3));
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      resetSplitRatio();
    }
  };

  const changeMobileView = (view) => {
    setMobileView(view);
    if (view === 'output') setHasUnreadOutput(false);
  };

  const showOutputForRun = useCallback(() => {
    const layout = mobileLayoutRef.current;
    if (layout.isCompact && layout.mobileView === 'code') {
      setMobileView('output');
      setHasUnreadOutput(false);
    }
  }, []);

  const markOutputUnread = useCallback(() => {
    const layout = mobileLayoutRef.current;
    if (layout.isCompact && layout.mobileView === 'code') setHasUnreadOutput(true);
  }, []);

  const workbenchClass = `ide-workbench ide-workbench--${effectiveSplitLayout}${
    isCompact ? ` ide-workbench--mobile-${mobileView}` : ''
  }`;
  let workbenchStyle;
  if (isCompact) {
    if (mobileView === 'split') {
      workbenchStyle = { gridTemplateRows: `${splitRatio}% 8px minmax(0, 1fr)` };
    }
  } else {
    const dimension = effectiveSplitLayout === 'horizontal' ? 'gridTemplateColumns' : 'gridTemplateRows';
    workbenchStyle = { [dimension]: `${splitRatio}% 6px minmax(0, 1fr)` };
  }

  return {
    isCompact, sidebarOpen, setSidebarOpen, splitLayout, effectiveSplitLayout,
    splitRatio, resetSplitRatio, workbenchClass, workbenchStyle, workbenchRef, startDragging, handleSplitterKeyDown,
    mobileView, hasUnreadOutput, changeMobileView, showOutputForRun, markOutputUnread,
    toggleSplitLayout: () => setSplitLayout((previous) => previous === 'horizontal' ? 'vertical' : 'horizontal'),
  };
}

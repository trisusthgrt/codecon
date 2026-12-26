import React, { useState, useRef, useEffect } from 'react';
import { LANGUAGE_META, getLanguageMeta } from './catalog';
import { CheckIcon, ChevronDownIcon, LanguageBadge } from '../../shared/ui/Icons';

let listboxCounter = 0;

const LanguagePicker = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const listboxIdRef = useRef(null);
  if (!listboxIdRef.current) {
    listboxCounter += 1;
    listboxIdRef.current = `cc-lang-listbox-${listboxCounter}`;
  }
  const listboxId = listboxIdRef.current;

  const selected = getLanguageMeta(value);

  useEffect(() => {
    const idx = LANGUAGE_META.findIndex((item) => item.id === value);
    if (idx >= 0) setActiveIndex(idx);
  }, [value, open]);

  useEffect(() => {
    if (open) listRef.current?.children[activeIndex]?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex, open]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSelect = (langId) => {
    onChange(langId);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setActiveIndex((prev) =>
          event.key === 'ArrowDown'
            ? (prev + 1) % LANGUAGE_META.length
            : (prev - 1 + LANGUAGE_META.length) % LANGUAGE_META.length
        );
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      if (open) {
        event.preventDefault();
        const chosen = LANGUAGE_META[activeIndex];
        if (chosen) handleSelect(chosen.id);
      }
    }
  };

  return (
    <div className="lang-picker" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`lang-picker__trigger ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={`Select language: ${selected.label}`}
      >
        <LanguageBadge lang={selected} size="sm" />
        <span className="lang-picker__label">{selected.label}</span>
        <span className="lang-picker__version">{selected.version}</span>
        <ChevronDownIcon
          size={14}
          className={`lang-picker__chevron ${open ? 'is-rotated' : ''}`}
        />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listboxId}
          role="listbox"
          aria-label="Programming languages"
          className="lang-picker__menu cc-scroll"
        >
          {LANGUAGE_META.map((lang, idx) => {
            const isSelected = lang.id === value;
            const isActive = idx === activeIndex;
            return (
              <li
                key={lang.id}
                role="option"
                aria-selected={isSelected}
                className={`lang-picker__option ${isSelected ? 'is-selected' : ''} ${
                  isActive ? 'is-active' : ''
                }`}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => handleSelect(lang.id)}
              >
                <LanguageBadge lang={lang} size="sm" />
                <div className="lang-picker__option-text">
                  <span className="lang-picker__option-name">{lang.label}</span>
                  <span className="lang-picker__option-runtime">
                    {lang.runtime} · v{lang.version}
                  </span>
                </div>
                <span className="lang-picker__check">
                  {isSelected && <CheckIcon size={14} />}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default LanguagePicker;

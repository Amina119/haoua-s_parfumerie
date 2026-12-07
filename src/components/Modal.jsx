import { useEffect, useId, useRef } from 'react';

/**
 * Accessible modal dialog. Closes on Escape and backdrop click; focus moves
 * into the dialog on open and returns to the previously focused element on close.
 * @param {{ open: boolean, title: string, onClose: () => void, children: import('react').ReactNode, footer?: import('react').ReactNode }} props
 */
export default function Modal({ open, title, onClose, children, footer }) {
  const titleId = useId();
  const panelRef = useRef(/** @type {HTMLDivElement | null} */ (null));

  useEffect(() => {
    if (!open) return undefined;
    const previouslyFocused = /** @type {HTMLElement | null} */ (document.activeElement);
    const panel = panelRef.current;
    const focusable = panel?.querySelector(
      'input, select, textarea, button:not([data-modal-close]), [href], [tabindex]:not([tabindex="-1"])',
    );
    /** @type {HTMLElement | null | undefined} */ (focusable ?? panel)?.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b1424]/55 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-[#e4d8d1] focus:outline-none"
      >
        <div className="flex items-center justify-between border-b border-[#efe4de] bg-gradient-to-r from-[#fbf3ee] to-white px-6 py-4">
          <h2 id={titleId} className="font-serif text-xl font-bold text-[#532337]">
            {title}
          </h2>
          <button
            type="button"
            data-modal-close
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-2xl text-gray-600 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            ×
          </button>
        </div>
        <div className="px-6 py-5 text-base text-gray-800">{children}</div>
        {footer && (
          <div className="flex flex-wrap justify-end gap-3 border-t border-gray-200 px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

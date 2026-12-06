import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Dialog({ children, onClose, titleId, className = '' }: { children: ReactNode; onClose: () => void; titleId: string; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    // React's autoFocus runs before the hidden dialog opens. Set the native attribute
    // so showModal chooses the form field rather than the preceding Close button.
    dialog.querySelector('input:not([type="file"]):not([readonly])')?.setAttribute('autofocus', '');
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);
  return <dialog ref={ref} aria-labelledby={titleId} className={className} onClose={() => { if (!ref.current?.open) onClose(); }}>
    <button className="icon-button dialog-close" type="button" aria-label="Close" onClick={() => ref.current?.close()}><X size={20} /></button>
    {children}
  </dialog>;
}

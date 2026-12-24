import { useEffect } from 'react';
import { X } from 'lucide-react';

interface FilmPreviewModalProps {
  open: boolean;
  onClose: () => void;
}

export function FilmPreviewModal({ open, onClose }: FilmPreviewModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-night/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Winter campus film preview"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl overflow-hidden rounded-sm border border-gold/40 bg-deep-forest"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gold/30 px-5 py-3">
          <p className="font-display text-lg font-normal text-ivory">
            Atharva University — Winter Campus Film
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close film preview"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm text-ivory hover:bg-ivory/15"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="aspect-video w-full bg-night">
          <video
            src="/assets/aistudio/3ce3136bedb737a5df4c787eeea0d4a4_4323f139.mp4"
            controls
            autoPlay
            loop
            playsInline
            className="h-full w-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}

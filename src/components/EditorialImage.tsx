import { useState } from 'react';
import { Compass } from 'lucide-react';

interface EditorialImageProps {
  src: string;
  alt: string;
  credit?: string;
  className?: string;
  imgClassName?: string;
}

/**
 * Editorial image wrapper with:
 * - Lazy loading
 * - Unified warm winter color grade (slight sepia + reduced harsh blue saturation)
 * - Optional subtle credit caption
 * - Graceful CSS/SVG fallback so broken frames never appear
 */
export function EditorialImage({
  src,
  alt,
  credit,
  className = '',
  imgClassName = '',
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className={`relative overflow-hidden bg-deep-forest ${className}`}>
      {!failed ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover transition-transform duration-200 ${imgClassName}`}
          style={{ filter: 'sepia(0.08) contrast(1.02) saturate(0.94)' }}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-deep-forest px-4 text-center text-ivory/80">
          <Compass className="h-6 w-6 text-gold" aria-hidden="true" />
          <span className="font-serif text-xs">{alt}</span>
        </div>
      )}
      {credit && (
        <figcaption className="pointer-events-none absolute right-2 bottom-2 bg-night/70 px-2 py-0.5 font-sans text-[10px] text-ivory/85">
          {credit}
        </figcaption>
      )}
    </figure>
  );
}

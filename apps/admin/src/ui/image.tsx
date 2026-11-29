import { ImageOff } from 'lucide-react';
import { useState } from 'react';

import { cn } from '@/lib/tv';

export const AssetImage = ({
  alt,
  className,
  src,
}: {
  alt: string;
  className?: string;
  src: string;
}) => {
  const [failed, setFailed] = useState(false);

  const [prevSrc, setPrevSrc] = useState(src);
  if (prevSrc !== src) {
    setPrevSrc(src);
    setFailed(false);
  }

  if (failed || src.trim() === '') {
    return (
      <span
        className={cn(
          'grid size-full place-items-center gap-1 bg-surface-muted text-ink-subtle',
          className,
        )}
      >
        <ImageOff aria-hidden className="size-5" />
        <span className="sr-only">{alt || '图片加载失败'}</span>
      </span>
    );
  }

  return (
    <img alt={alt} className={className} loading="lazy" onError={() => setFailed(true)} src={src} />
  );
};

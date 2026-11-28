import { ExternalLink } from 'lucide-react';

import { Button } from '@/ui/button';
import { AppDialog } from '@/ui/overlay';

export const ImageViewerDialog = ({
  onClose,
  onExited,
  open,
  viewer,
}: {
  onClose: () => void;
  onExited?: () => void;
  open: boolean;
  viewer: { src: string; alt: string; assetId: string | null } | null;
}) => {
  const title = viewer && viewer.alt.length > 0 ? viewer.alt : '正文图片';

  return (
    <AppDialog
      isOpen={open}
      onExited={onExited}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      size="lg"
      title={title}
    >
      {viewer ? (
        <div className="grid gap-3">
          {viewer.assetId ? (
            <p className="font-mono text-2xs text-ink-dim">受管资产 · id {viewer.assetId}</p>
          ) : null}
          <img
            alt={title}
            className="max-h-[70dvh] w-full rounded-sheet object-contain"
            src={viewer.src}
          />
          <div className="flex justify-end">
            <Button
              icon={<ExternalLink aria-hidden />}
              onPress={() => window.open(viewer.src, '_blank', 'noopener')}
              size="sm"
              tone="ghost"
            >
              在新标签打开原图
            </Button>
          </div>
        </div>
      ) : null}
    </AppDialog>
  );
};

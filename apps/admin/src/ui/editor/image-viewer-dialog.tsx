import { ExternalLink } from 'lucide-react';

import { Button } from '@/ui/primitives/button';
import { AppDialog } from '@/ui/primitives/dialog';
import { Badge } from '@/ui/primitives/surface';

export interface ImageViewerState {
  alt: string;
  assetId: number | null;
  src: string;
}

export const ImageViewerDialog = ({
  onClose,
  onExited,
  open,
  viewer,
}: {
  onClose: () => void;
  onExited?: () => void;
  open: boolean;
  viewer: ImageViewerState | null;
}) => {
  const title = viewer && viewer.alt.length > 0 ? viewer.alt : '正文图片';

  return (
    <AppDialog
      onExited={onExited}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      open={open}
      size="editor"
      title={title}
    >
      {viewer ? (
        <div className="grid gap-4">
          {viewer.assetId !== null ? (
            <div>
              <Badge pill tone="accent">
                受管资产 #{viewer.assetId}
              </Badge>
            </div>
          ) : null}
          <div className="overflow-hidden rounded-panel bg-surface-subtle p-2">
            <img
              alt={title}
              className="mx-auto max-h-[65dvh] rounded-control object-contain"
              src={viewer.src}
            />
          </div>
          <div className="flex justify-end">
            <Button
              icon={<ExternalLink aria-hidden />}
              onClick={() => window.open(viewer.src, '_blank', 'noopener,noreferrer')}
              size="sm"
              tone="outline"
            >
              在新标签打开原图
            </Button>
          </div>
        </div>
      ) : null}
    </AppDialog>
  );
};

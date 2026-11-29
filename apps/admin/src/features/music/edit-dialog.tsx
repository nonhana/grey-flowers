import type { AssetDto, MusicAdmin, MusicUpdateInput } from '@grey-flowers/contracts';
import { musicUpdateInputSchema } from '@grey-flowers/contracts';
import { useMutation } from '@tanstack/react-query';
import { ImagePlus } from 'lucide-react';
import { useState } from 'react';

import { apiClient } from '@/app/api/index';
import { invalidateMusicAfterMutation } from '@/app/server-state/modules/music';
import { useOpenSession } from '@/hooks/use-open-session';
import { apiErrorMessage } from '@/lib/error-message';
import { formatDuration } from '@/lib/format';
import { toast } from '@/lib/toast';
import { AssetImage } from '@/ui/image';
import { Button } from '@/ui/primitives/button';
import { AppDialog } from '@/ui/primitives/dialog';
import { FieldLabel, Form, TextField } from '@/ui/primitives/field';
import { AlertBanner, MetaLine } from '@/ui/primitives/surface';
import { AssetPickerDialog } from '@/widgets/asset-picker';

interface EditFormState {
  album: string;
  artist: string;
  cover: string;
  coverAssetId: number | null;
  title: string;
}

const EditForm = ({ music, onClose }: { music: MusicAdmin; onClose: () => void }) => {
  const [form, setForm] = useState<EditFormState>({
    album: music.album,
    artist: music.artist,
    cover: music.cover,
    coverAssetId: music.coverAssetId,
    title: music.title,
  });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: (input: MusicUpdateInput) => apiClient.music.update(music.id, input),
    onError: (saveError) => {
      setError(apiErrorMessage(saveError));
    },
    onSuccess: async () => {
      onClose();
      toast.success('已保存修改');
      await invalidateMusicAfterMutation();
    },
  });

  const save = () => {
    const input: MusicUpdateInput = {
      album: form.album.trim(),
      artist: form.artist.trim(),
      title: form.title.trim(),
      ...(form.coverAssetId === null
        ? { cover: form.cover.trim() }
        : { coverAssetId: form.coverAssetId }),
    };
    const parsed = musicUpdateInputSchema.safeParse(input);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? '保存失败');
      return;
    }
    setError(null);
    saveMutation.mutate(parsed.data);
  };

  return (
    <>
      <Form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <div
          className="
            grid grid-cols-[3.5rem_1fr] items-center gap-3 rounded-control bg-surface-subtle p-2.5
          "
        >
          <span
            className="
              grid size-14 shrink-0 place-items-center overflow-hidden rounded-thumb bg-surface
            "
          >
            {music.cover ? (
              <AssetImage alt="" className="size-full object-cover" src={music.cover} />
            ) : null}
          </span>
          <span className="grid min-w-0 gap-1">
            <span className="truncate text-body font-semibold text-ink">{music.title}</span>
            <MetaLine>
              <span>{formatDuration(music.seconds)}</span>
              <span className="truncate">{music.sourceAsset?.storageKey ?? music.src}</span>
            </MetaLine>
          </span>
        </div>

        <TextField
          label="标题"
          onChange={(value) => setForm((current) => ({ ...current, title: value }))}
          placeholder="输入音乐标题"
          required
          value={form.title}
        />
        <TextField
          label="艺术家"
          onChange={(value) => setForm((current) => ({ ...current, artist: value }))}
          placeholder="输入艺术家名称"
          value={form.artist}
        />
        <TextField
          label="专辑"
          onChange={(value) => setForm((current) => ({ ...current, album: value }))}
          placeholder="输入专辑名称"
          value={form.album}
        />

        <div className="grid gap-2">
          <FieldLabel>封面</FieldLabel>
          {form.cover ? (
            <div className="overflow-hidden rounded-control bg-surface-subtle shadow-ambient">
              <AssetImage
                alt="封面预览"
                className="aspect-video w-full object-cover"
                src={form.cover}
              />
            </div>
          ) : null}
          <div>
            <Button
              icon={<ImagePlus aria-hidden />}
              onClick={() => setPickerOpen(true)}
              size="sm"
              tone="outline"
            >
              更换封面
            </Button>
          </div>
        </div>

        {error ? <AlertBanner tone="danger">{error}</AlertBanner> : null}

        <div className="flex justify-end gap-2">
          <Button disabled={saveMutation.isPending} onClick={onClose} tone="outline">
            取消
          </Button>
          <Button busy={saveMutation.isPending} tone="primary" type="submit">
            保存修改
          </Button>
        </div>
      </Form>

      <AssetPickerDialog
        mediaType="IMAGE"
        onClose={() => setPickerOpen(false)}
        onSelect={(asset: AssetDto) => {
          setForm((current) => ({
            ...current,
            cover: asset.deliveryUrl,
            coverAssetId: asset.id,
          }));
          setPickerOpen(false);
        }}
        open={pickerOpen}
        title="选择音乐封面"
      />
    </>
  );
};

export const EditMusicDialog = ({
  music,
  onClose,
  onExited,
  open,
}: {
  music: MusicAdmin | null;
  onClose: () => void;
  onExited?: () => void;
  open: boolean;
}) => {
  const session = useOpenSession(open);

  return (
    <AppDialog
      onExited={onExited}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      open={open}
      size="form"
      title="编辑音乐"
    >
      {music ? <EditForm key={session} music={music} onClose={onClose} /> : null}
    </AppDialog>
  );
};

import { musicCreateInputSchema } from '@grey-flowers/contracts';
import { useNavigate } from '@tanstack/react-router';
import { FileUp, ImagePlus, Upload } from 'lucide-react';
import type * as MusicMetadata from 'music-metadata';
import { useEffect, useRef, useState } from 'react';

import { apiClient } from '@/app/api/index';
import { markAssetsStale } from '@/app/server-state/modules/assets';
import { invalidateMusicAfterMutation } from '@/app/server-state/modules/music';
import { apiErrorMessage } from '@/lib/error-message';
import { formatDuration } from '@/lib/format';
import { AUDIO_ACCEPT_MAP } from '@/lib/media-accept';
import { toast } from '@/lib/toast';
import { uploadSizeError } from '@/lib/upload-limits';
import { FileDrop } from '@/ui/file-drop';
import { AssetImage } from '@/ui/image';
import { Button } from '@/ui/primitives/button';
import { FieldLabel, Form, TextField } from '@/ui/primitives/field';
import { ProgressBar } from '@/ui/primitives/progress';
import { AlertBanner, Card, MetaLine } from '@/ui/primitives/surface';
import { AssetPickerDialog } from '@/widgets/asset-picker';

const metadataInputSchema = musicCreateInputSchema.pick({
  album: true,
  artist: true,
  seconds: true,
  title: true,
});
type Phase = 'idle' | 'parsing' | 'ready';

interface WizForm {
  album: string;
  artist: string;
  cover: string;
  coverAssetId: number | null;
  seconds: number;
  title: string;
}

interface EmbeddedCover {
  blob: Blob;
  objectUrl: string;
}

const EMPTY_FORM: WizForm = {
  album: '',
  artist: '',
  cover: '',
  coverAssetId: null,
  seconds: 0,
  title: '',
};

const FILE_EXTENSION_RE = /\.[^/.]+$/;
const AUDIO_FILENAME_RE = /\.(?:mp3|flac|wav|ogg|aac)$/i;

const fallbackTitle = (name: string) => name.replace(FILE_EXTENSION_RE, '') || '未命名';

// 不随上传页静态加载，拖入/悬停时预取 music-metadata
let parserPromise: Promise<typeof MusicMetadata> | null = null;
const prefetchParser = () => (parserPromise ??= import('music-metadata'));

export const UploadWizard = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const [form, setForm] = useState<WizForm>(EMPTY_FORM);
  const [embeddedCover, setEmbeddedCover] = useState<EmbeddedCover | null>(null);
  const [uploaded, setUploaded] = useState<{
    coverAssetId: number | null;
    sourceAssetId: number | null;
  }>({ coverAssetId: null, sourceAssetId: null });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const latestFileRef = useRef<File | null>(null);

  // 外部系统同步：内嵌封面 objectURL 跟随组件生命周期释放
  useEffect(
    () => () => {
      if (embeddedCover) URL.revokeObjectURL(embeddedCover.objectUrl);
    },
    [embeddedCover],
  );

  const startWithFile = async (target: File) => {
    const isAudio = target.type.startsWith('audio/') || AUDIO_FILENAME_RE.test(target.name);
    if (!isAudio) {
      setError('请选择音频文件');
      return;
    }
    const sizeError = uploadSizeError(target, 'AUDIO');
    if (sizeError !== null) {
      setError(sizeError);
      return;
    }
    latestFileRef.current = target;
    setFile(target);
    setPhase('parsing');
    setProgress(0);
    setError('');
    setSaveError('');
    setUploaded({ coverAssetId: null, sourceAssetId: null });

    const degrade = (title: string) => {
      setForm({
        album: '',
        artist: '',
        cover: '',
        coverAssetId: null,
        seconds: 0,
        title,
      });
      setEmbeddedCover(null);
      setPhase('ready');
    };

    try {
      const { parseBlob } = await prefetchParser();
      const { common, format } = await parseBlob(target);
      if (latestFileRef.current !== target) return;
      const picture = common.picture?.[0];
      const embedded = picture
        ? (() => {
            const blob = new Blob([picture.data.slice()], {
              type: picture.format,
            });
            return { blob, objectUrl: URL.createObjectURL(blob) };
          })()
        : null;

      const parsedTitle = common.title?.trim();
      setForm({
        album: common.album ?? '',
        artist: common.artist ?? '',
        cover: embedded?.objectUrl ?? '',
        coverAssetId: null,
        seconds:
          typeof format.duration === 'number' && format.duration > 0
            ? Math.round(format.duration)
            : 0,
        title: parsedTitle && parsedTitle.length > 0 ? parsedTitle : fallbackTitle(target.name),
      });
      setEmbeddedCover(embedded);
      setPhase('ready');
    } catch {
      if (latestFileRef.current !== target) return;
      degrade(fallbackTitle(target.name));
      setError('未能解析文件元数据，已用文件名作为标题，可手动补全');
    }
  };

  const canSave = phase === 'ready' && form.title.trim().length > 0 && form.cover.trim().length > 0;

  const save = async () => {
    if (!canSave || !file) return;
    const metadata = metadataInputSchema.safeParse({
      album: form.album.trim(),
      artist: form.artist.trim(),
      seconds: form.seconds,
      title: form.title.trim(),
    });
    if (!metadata.success) {
      setSaveError(metadata.error.issues[0]?.message ?? '输入不合法');
      return;
    }

    setSaving(true);
    setSaveError('');
    setProgress(0);
    const done = {
      coverAssetId: uploaded.coverAssetId,
      sourceAssetId: uploaded.sourceAssetId,
    };
    const remember = (patch: Partial<typeof done>) => {
      Object.assign(done, patch);
      setUploaded((current) => ({ ...current, ...patch }));
    };

    const uploadSource = async (): Promise<{ id: number }> => {
      if (done.sourceAssetId !== null) return { id: done.sourceAssetId };
      const asset = await apiClient.assets.upload({ file }, setProgress, {
        durationMs: form.seconds * 1000,
      });
      remember({ sourceAssetId: asset.id });
      return asset;
    };

    const uploadCover = async () => {
      const existing = form.coverAssetId ?? done.coverAssetId;
      if (existing !== null) return existing;
      if (!embeddedCover) return null;
      const coverFile = new File([embeddedCover.blob], 'cover', {
        type: embeddedCover.blob.type,
      });
      const asset = await apiClient.assets.upload({ file: coverFile });
      remember({ coverAssetId: asset.id });
      return asset.id;
    };

    try {
      const [sourceAsset, pickedCoverAssetId] = await Promise.all([uploadSource(), uploadCover()]);
      const coverAssetId = form.coverAssetId ?? pickedCoverAssetId;

      await apiClient.music.create({
        album: form.album.trim(),
        artist: form.artist.trim(),
        seconds: form.seconds,
        sourceAssetId: sourceAsset.id,
        title: form.title.trim(),
        ...(coverAssetId === null ? { cover: form.cover.trim() } : { coverAssetId }),
      });

      if (embeddedCover) URL.revokeObjectURL(embeddedCover.objectUrl);
      markAssetsStale();
      await invalidateMusicAfterMutation();
      toast.success('已加入音乐库');
      await navigate({ to: '/music' });
    } catch (cause) {
      setSaveError(apiErrorMessage(cause));
      setSaving(false);
    }
  };

  const isParsing = phase === 'parsing';

  return (
    <div className="grid gap-5">
      <Card className="p-5">
        <div className="grid gap-4">
          <div
            onDragEnter={() => void prefetchParser()}
            onPointerEnter={() => void prefetchParser()}
          >
            <FileDrop
              accept={AUDIO_ACCEPT_MAP}
              busy={isParsing || saving}
              onFile={(target) => void startWithFile(target)}
              onRejected={() => setError('请选择音频文件')}
            >
              <FileUp aria-hidden className="size-4 shrink-0 text-accent-solid" />
              <span className="truncate">
                {isParsing || saving ? file?.name : '拖入音频文件，或点击选择'}
              </span>
              <span className="ml-auto shrink-0 font-mono text-caption text-ink-subtle">
                {isParsing
                  ? '正在解析元数据…'
                  : file
                    ? `已选择 · ${(file.size / 1024 / 1024).toFixed(1)} MB`
                    : 'MP3 / FLAC / WAV / OGG / AAC'}
              </span>
            </FileDrop>
          </div>

          {saving ? <ProgressBar label="上传音源" value={Math.round(progress * 100)} /> : null}

          {error ? <AlertBanner tone="danger">{error}</AlertBanner> : null}
        </div>
      </Card>

      {phase === 'ready' ? (
        <Card className="p-5">
          <Form
            className="grid gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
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
            <div className="grid gap-1.5">
              <FieldLabel>时长（已从文件解析）</FieldLabel>
              <p className="font-mono text-body text-ink">{formatDuration(form.seconds)}</p>
            </div>

            <div className="grid gap-2.5">
              <FieldLabel>封面</FieldLabel>
              {form.cover ? (
                <div className="overflow-hidden rounded-control bg-surface-subtle shadow-ambient">
                  <AssetImage
                    alt="封面预览"
                    className="aspect-video w-full object-cover"
                    src={form.cover}
                  />
                </div>
              ) : (
                <AlertBanner tone="local">
                  这个文件没有内嵌封面，请上传或挑选一张封面后再保存
                </AlertBanner>
              )}
              <div>
                <Button
                  icon={<ImagePlus aria-hidden />}
                  onClick={() => setPickerOpen(true)}
                  size="sm"
                  tone="outline"
                >
                  {form.cover ? '更换封面' : '选择或上传封面'}
                </Button>
              </div>
            </div>

            <MetaLine>
              <span>音源</span>
              <span className="truncate">{file?.name ?? ''}</span>
            </MetaLine>

            {saveError ? <AlertBanner tone="danger">{saveError}</AlertBanner> : null}

            <div className="flex justify-end">
              <Button
                busy={saving}
                disabled={!canSave}
                icon={<Upload aria-hidden />}
                tone="primary"
                type="submit"
              >
                保存到音乐库
              </Button>
            </div>
          </Form>
        </Card>
      ) : null}

      <AssetPickerDialog
        mediaType="IMAGE"
        onClose={() => setPickerOpen(false)}
        onSelect={(asset) => {
          setForm((current) => ({
            ...current,
            cover: asset.deliveryUrl,
            coverAssetId: asset.id,
          }));
          setEmbeddedCover(null);
          setPickerOpen(false);
        }}
        open={pickerOpen}
        title="选择音乐封面"
      />
    </div>
  );
};

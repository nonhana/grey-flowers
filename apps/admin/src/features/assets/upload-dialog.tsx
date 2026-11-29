import { FileUp, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { apiClient, isAbortError } from '@/app/api';
import { invalidateAssetsAfterMutation } from '@/app/server-state/modules/assets';
import { useOpenSession } from '@/hooks/use-open-session';
import { usePasteFiles } from '@/hooks/use-paste-files';
import { ANY_ACCEPT_MAP, fileMatchesAccept, mediaTypeOfFile } from '@/lib/media-accept';
import { toast } from '@/lib/toast';
import { maxUploadMb, uploadSizeError } from '@/lib/upload-limits';
import { FileDrop } from '@/ui/file-drop';
import { Button } from '@/ui/primitives/button';
import { AppDialog } from '@/ui/primitives/dialog';
import { FieldLabel } from '@/ui/primitives/field';
import { ProgressBar } from '@/ui/primitives/progress';
import { AlertBanner } from '@/ui/primitives/surface';

import { assetErrorMessage } from './display';

type Phase = 'error' | 'idle' | 'uploading';

const UploadForm = ({
  onClearAbort,
  onRegisterAbort,
  onUploaded,
  setOpen,
}: {
  onClearAbort: (controller: AbortController) => void;
  onRegisterAbort: (controller: AbortController) => void;
  onUploaded: () => void;
  setOpen: (value: boolean) => void;
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState('');

  const acceptLabel = '图片或音频';
  usePasteFiles({
    enabled: true,
    onFiles: (files) => {
      if (phase === 'uploading') return;
      setPhase('idle');
      const accepted = files.filter((item) => fileMatchesAccept(ANY_ACCEPT_MAP, item));
      if (accepted.length === 0) {
        setFile(null);
        setError(`剪贴板里没有可上传的${acceptLabel}文件`);
        return;
      }
      const sizeError = uploadSizeError(accepted[0], mediaTypeOfFile(accepted[0]));
      if (sizeError !== null) {
        setFile(null);
        setError(sizeError);
        return;
      }
      setFile(accepted[0]);
      setError('');
    },
  });

  const canSubmit = file !== null && phase !== 'uploading';
  const submit = async () => {
    if (file === null) return;

    const controller = new AbortController();
    onRegisterAbort(controller);
    setPhase('uploading');
    setProgress(0);
    setError('');

    try {
      await apiClient.assets.upload({ file }, setProgress, undefined, controller.signal);
      await invalidateAssetsAfterMutation();
      toast.success(mediaTypeOfFile(file) === 'AUDIO' ? '音频已上传' : '图片已上传');
      onUploaded();
      setOpen(false);
    } catch (cause) {
      if (isAbortError(cause)) {
        toast.info('已取消上传');
        setPhase('idle');
        setProgress(0);
      } else {
        setError(assetErrorMessage(cause));
        setPhase('error');
      }
    }
    onClearAbort(controller);
  };

  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <FieldLabel>文件</FieldLabel>
        <FileDrop
          accept={ANY_ACCEPT_MAP}
          busy={phase === 'uploading'}
          noPaste
          onFile={(target) => {
            const sizeError = uploadSizeError(target, mediaTypeOfFile(target));
            if (sizeError !== null) {
              setFile(null);
              setPhase('idle');
              setError(sizeError);
              return;
            }
            setFile(target);
            setPhase('idle');
            setError('');
          }}
          onRejected={() => {
            setFile(null);
            setPhase('idle');
            setError('文件类型不支持');
          }}
        >
          <FileUp aria-hidden className="size-4 shrink-0 text-accent-solid" />
          <span className="truncate">{file ? file.name : '选择要上传的文件或直接粘贴'}</span>
          <span className="ml-auto shrink-0 font-mono text-caption text-ink-subtle">
            {file ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : acceptLabel}
          </span>
        </FileDrop>
        <p className="text-caption text-ink-subtle">
          {`图片上限 ${maxUploadMb('IMAGE')} MB · 音频上限 ${maxUploadMb('AUDIO')} MB`}
        </p>
      </div>

      {phase === 'uploading' ? (
        <ProgressBar label="上传进度" value={Math.round(progress * 100)} />
      ) : null}

      {error ? <AlertBanner tone="danger">{error}</AlertBanner> : null}

      <div className="flex items-center justify-end gap-2">
        <Button onClick={() => setOpen(false)} tone="outline">
          取消
        </Button>
        <Button
          busy={phase === 'uploading'}
          disabled={!canSubmit}
          icon={<Upload aria-hidden />}
          onClick={() => void submit()}
          tone="primary"
        >
          {phase === 'error' ? '重试' : '上传'}
        </Button>
      </div>
    </div>
  );
};

export const UploadDialog = ({
  onUploaded,
  open,
  setOpen,
}: {
  onUploaded: () => void;
  open: boolean;
  setOpen: (value: boolean) => void;
}) => {
  const abortRef = useRef<AbortController | null>(null);

  // 外部系统同步：弹窗卸载时中断仍在途的文件上传请求
  useEffect(() => () => abortRef.current?.abort(), []);

  const session = useOpenSession(open);

  const close = () => {
    abortRef.current?.abort();
    setOpen(false);
  };

  return (
    <AppDialog
      onOpenChange={(value) => (value ? setOpen(true) : close())}
      open={open}
      size="form"
      title="上传资产"
    >
      <UploadForm
        key={session}
        onClearAbort={(controller) => {
          if (abortRef.current === controller) abortRef.current = null;
        }}
        onRegisterAbort={(controller) => {
          abortRef.current = controller;
        }}
        onUploaded={onUploaded}
        setOpen={close}
      />
    </AppDialog>
  );
};

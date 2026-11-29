import type { ReactNode } from 'react';
import { useId } from 'react';
import { useDropzone } from 'react-dropzone';

import { cn } from '@/lib/tv';

/** 文件选择器，支持点击与拖放上传 */
export const FileDrop = ({
  accept,
  busy = false,
  children,
  className,
  noPaste = false,
  onFile,
  onRejected,
}: {
  accept: Record<string, ReadonlyArray<string>>;
  busy?: boolean;
  children: ReactNode;
  className?: string;
  noPaste?: boolean;
  onFile: (file: File) => void;
  onRejected?: () => void;
}) => {
  const inputId = useId();
  const { getInputProps, getRootProps, isDragActive, isDragReject } = useDropzone({
    accept,
    disabled: busy,
    multiple: false,
    noClick: true,
    noPaste,
    onDrop: (acceptedFiles) => {
      if (acceptedFiles.length > 0) onFile(acceptedFiles[0]);
      else onRejected?.();
    },
  });

  return (
    <label
      className={cn(
        `
          flex min-h-18 cursor-pointer items-center gap-3 rounded-control border border-dashed
          border-line-strong bg-surface px-4 py-3 text-label text-ink-muted
          transition-[border-color,background-color,color] duration-feedback ease-out-soft
          focus-within:border-accent-focus focus-within:shadow-field-focus
          mouse:hover:border-accent-line mouse:hover:bg-accent-wash/40
        `,
        isDragActive && 'border-accent-focus bg-accent-wash text-accent-solid',
        isDragReject && 'border-danger-line bg-danger-wash text-danger-ink',
        busy && 'pointer-events-none opacity-60',
        className,
      )}
      {...getRootProps()}
      htmlFor={inputId}
    >
      <input {...getInputProps({ className: 'sr-only', id: inputId })} />
      {children}
    </label>
  );
};

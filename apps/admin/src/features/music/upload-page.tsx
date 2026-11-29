import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';

import { PageHeader, PageShell } from '@/ui/primitives/surface';

import { UploadWizard } from './upload-wizard';

export const MusicUploadPage = () => (
  <PageShell width="narrow">
    <PageHeader
      description="选择音频文件后自动解析元数据与内嵌封面，解析失败也能手动补全"
      leading={
        <Link
          aria-label="返回音乐库"
          className="
            grid size-9 press place-items-center rounded-pill text-ink-muted transition-colors
            duration-feedback ease-out-soft
            mouse:hover:bg-accent-wash mouse:hover:text-accent-solid
          "
          to="/music"
        >
          <ArrowLeft aria-hidden className="size-4.5" />
        </Link>
      }
      title="上传音乐"
    />

    <div className="mt-6">
      <UploadWizard />
    </div>
  </PageShell>
);

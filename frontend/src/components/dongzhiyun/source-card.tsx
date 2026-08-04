import { Button } from '@/components/ui/button';
import { IReferenceChunk } from '@/interfaces/database/chat';
import { cn } from '@/lib/utils';
import DOMPurify from 'dompurify';
import { ExternalLink, FileText } from 'lucide-react';

type SourceCardProps = {
  chunk?: IReferenceChunk;
  documentName?: string;
  documentUrl?: string;
  thumbnail?: string;
  fileIcon?: React.ReactNode;
  onOpen?: () => void;
  className?: string;
};

const percent = (value?: number) => {
  if (typeof value !== 'number' || Number.isNaN(value)) return '暂无评分';
  return `${Math.round(value * 100)}%`;
};

const positionsLabel = (positions?: number[]) => {
  if (!positions?.length) return '暂无坐标';
  const page = positions[0];
  return Number.isFinite(page) ? `第 ${page + 1} 页` : '已有坐标';
};

export function SourceCard({
  chunk,
  documentName,
  documentUrl,
  thumbnail,
  fileIcon,
  onOpen,
  className,
}: SourceCardProps) {
  const title = documentName || chunk?.document_name || '未知文档';
  const canOpen = Boolean(onOpen || documentUrl);

  const handleOpen = () => {
    if (onOpen) {
      onOpen();
      return;
    }
    if (documentUrl) {
      window.open(documentUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <article
      className={cn(
        'w-[min(680px,78vw)] rounded-lg border border-border-button bg-bg-component p-4 shadow-[0_18px_48px_rgba(16,42,42,0.14)]',
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-accent-primary/10 text-accent-primary">
          {thumbnail ? (
            <img src={thumbnail} alt="" className="size-full object-cover" />
          ) : (
            fileIcon || <FileText className="size-5" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-text-primary">
            {title}
          </div>
          <div className="mt-1 flex flex-wrap gap-2 text-xs text-text-secondary">
            <span>相似度 {percent(chunk?.similarity)}</span>
            <span>向量 {percent(chunk?.vector_similarity)}</span>
            <span>关键词 {percent(chunk?.term_similarity)}</span>
            <span>{positionsLabel(chunk?.positions)}</span>
          </div>
        </div>
      </div>

      <div
        className="mt-3 max-h-48 overflow-auto rounded-lg bg-[#F7F8FA] p-3 text-sm leading-6 text-text-primary"
        dangerouslySetInnerHTML={{
          __html: DOMPurify.sanitize(chunk?.content ?? '暂无片段内容'),
        }}
        dir="auto"
      />

      <div className="mt-3 flex justify-end">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!canOpen}
          onClick={handleOpen}
        >
          <ExternalLink className="size-4" />
          打开原文片段
        </Button>
      </div>
    </article>
  );
}

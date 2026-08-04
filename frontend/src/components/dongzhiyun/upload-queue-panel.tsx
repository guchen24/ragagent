import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn, formatBytes } from '@/lib/utils';
import { CheckCircle2, FileText, RefreshCw, XCircle } from 'lucide-react';

export type UploadQueueStatus =
  | 'queued'
  | 'uploading'
  | 'parsing'
  | 'done'
  | 'failed';

export type UploadQueueItem = {
  id: string;
  name: string;
  size: number;
  status: UploadQueueStatus;
  progress: number;
  error?: string;
};

type UploadQueuePanelProps = {
  items: UploadQueueItem[];
  onRetry?: (id: string) => void;
};

const statusText: Record<UploadQueueStatus, string> = {
  queued: '等待上传',
  uploading: '上传中',
  parsing: '解析中',
  done: '已完成',
  failed: '失败',
};

const statusClass: Record<UploadQueueStatus, string> = {
  queued: 'text-text-secondary bg-bg-list',
  uploading: 'text-accent-primary bg-accent-primary/10',
  parsing: 'text-[#9A6A13] bg-[#F7E9C8]',
  done: 'text-state-success bg-state-success-5',
  failed: 'text-state-error bg-state-error-5',
};

export function UploadQueuePanel({ items, onRetry }: UploadQueuePanelProps) {
  if (!items.length) return null;

  return (
    <section className="rounded-lg border border-border-button bg-[#F7F8FA] p-3">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-medium text-text-primary">上传与解析进度</h3>
        <span className="text-xs text-text-secondary">{items.length} 个文件</span>
      </div>
      <div className="max-h-56 space-y-2 overflow-auto pr-1">
        {items.map((item) => {
          const done = item.status === 'done';
          const failed = item.status === 'failed';
          return (
            <article
              key={item.id}
              className="rounded-lg border border-border-button bg-bg-component p-3"
            >
              <div className="flex items-start gap-3">
                <FileText className="mt-0.5 size-4 shrink-0 text-text-secondary" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-text-primary">
                      {item.name}
                    </span>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2 py-0.5 text-xs',
                        statusClass[item.status],
                      )}
                    >
                      {statusText[item.status]}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-text-secondary">
                    {formatBytes(item.size)}
                    {item.error ? ` · ${item.error}` : ''}
                  </div>
                  {!done && !failed && (
                    <Progress value={item.progress} className="mt-2 h-1.5" />
                  )}
                </div>
                {done && <CheckCircle2 className="size-4 text-state-success" />}
                {failed && (
                  <div className="flex items-center gap-1">
                    <XCircle className="size-4 text-state-error" />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2"
                      onClick={() => onRetry?.(item.id)}
                    >
                      <RefreshCw className="size-3.5" />
                      重试
                    </Button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

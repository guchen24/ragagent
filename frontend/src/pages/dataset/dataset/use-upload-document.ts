import { UploadFormSchemaType } from '@/components/file-upload-dialog';
import {
  UploadQueueItem,
  UploadQueueStatus,
} from '@/components/dongzhiyun/upload-queue-panel';
import { useSetModalState } from '@/hooks/common-hooks';
import {
  useRunDocument,
  useUploadDocument,
} from '@/hooks/use-document-request';
import { useCallback, useMemo, useState } from 'react';

type UploadQueueRecord = UploadQueueItem & {
  file: File;
  parseOnCreation?: boolean;
  parserConfig?: Record<string, any>;
};

const queueId = (file: File) => `${file.name}-${file.size}-${file.lastModified}`;

const toQueueItem = (file: File): UploadQueueRecord => ({
  id: queueId(file),
  name: file.name,
  size: file.size,
  status: 'queued',
  progress: 0,
  file,
});

export const useHandleUploadDocument = () => {
  const {
    visible: documentUploadVisible,
    hideModal: hideDocumentUploadModal,
    showModal: showDocumentUploadModal,
  } = useSetModalState();
  const { uploadDocument, loading } = useUploadDocument();
  const { runDocumentByIds } = useRunDocument();
  const [queue, setQueue] = useState<UploadQueueRecord[]>([]);

  const updateQueueItem = useCallback(
    (id: string, patch: Partial<UploadQueueRecord>) => {
      setQueue((items) =>
        items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      );
    },
    [],
  );

  const uploadOne = useCallback(
    async (
      file: File,
      parserConfig: Record<string, any> | undefined,
      parseOnCreation: boolean | undefined,
    ) => {
      const id = queueId(file);
      const setStatus = (
        status: UploadQueueStatus,
        progress: number,
        error?: string,
      ) => updateQueueItem(id, { status, progress, error });

      setStatus('uploading', 30);
      const ret = await uploadDocument([file], parserConfig);
      const isSuccess = ret?.code === 0;
      const isPartialSuccess = ret?.code === 500 && ret?.data?.length > 0;

      if (!isSuccess && !isPartialSuccess) {
        setStatus('failed', 100, ret?.message || '上传失败');
        return ret?.code ?? 500;
      }

      const documentIds = ret.data?.map((x: any) => x.id).filter(Boolean) ?? [];
      if (parseOnCreation && documentIds.length > 0) {
        setStatus('parsing', 70);
        await runDocumentByIds({ documentIds, run: 1 });
      }

      setStatus('done', 100);
      return 0;
    },
    [runDocumentByIds, updateQueueItem, uploadDocument],
  );

  const onDocumentUploadOk = useCallback(
    async ({
      fileList,
      parseOnCreation,
      tableColumnMode,
      tableColumnRoles,
    }: UploadFormSchemaType) => {
      if (fileList.length > 0) {
        // Build parser_config if column roles are configured
        let parserConfig: Record<string, any> | undefined;
        if (
          tableColumnMode === 'manual' &&
          tableColumnRoles &&
          Object.keys(tableColumnRoles).length > 0
        ) {
          parserConfig = {
            table_column_mode: 'manual',
            table_column_roles: tableColumnRoles,
          };
        }

        const files = fileList as File[];
        setQueue(
          files.map((file) => ({
            ...toQueueItem(file),
            parseOnCreation,
            parserConfig,
          })),
        );

        const results = await Promise.all(
          files.map((file) => uploadOne(file, parserConfig, parseOnCreation)),
        );
        const failed = results.some((code) => code !== 0);
        if (!failed) {
          return 0;
        }

        return 500;
      }
    },
    [uploadOne],
  );

  const retryUpload = useCallback(
    async (id: string) => {
      const item = queue.find((x) => x.id === id);
      if (!item) return;
      await uploadOne(item.file, item.parserConfig, item.parseOnCreation);
    },
    [queue, uploadOne],
  );

  const uploadQueue = useMemo<UploadQueueItem[]>(
    () =>
      queue.map((item) => ({
        id: item.id,
        name: item.name,
        size: item.size,
        status: item.status,
        progress: item.progress,
        error: item.error,
      })),
    [queue],
  );

  return {
    documentUploadLoading: loading,
    onDocumentUploadOk,
    retryUpload,
    uploadQueue,
    documentUploadVisible,
    hideDocumentUploadModal,
    showDocumentUploadModal,
  };
};

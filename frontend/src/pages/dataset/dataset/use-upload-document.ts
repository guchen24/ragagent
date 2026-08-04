import { UploadFormSchemaType } from "@/components/file-upload-dialog";
import {
  UploadQueueItem,
  UploadQueueStatus,
} from "@/components/dongzhiyun/upload-queue-panel";
import { useSetModalState } from "@/hooks/common-hooks";
import {
  useRunDocument,
  useUploadDocument,
} from "@/hooks/use-document-request";
import { useCallback, useMemo, useState } from "react";

const MAX_UPLOAD_CONCURRENCY = 3;

type UploadQueueRecord = UploadQueueItem & {
  file: File;
  documentIds?: string[];
  parseOnCreation?: boolean;
  parserConfig?: Record<string, any>;
};

const queueId = (file: File, index = 0) =>
  `${index}-${file.name}-${file.size}-${file.lastModified}`;

const toQueueItem = (file: File, index: number): UploadQueueRecord => ({
  id: queueId(file, index),
  name: file.name,
  size: file.size,
  status: "queued",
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
      id: string,
      parserConfig: Record<string, any> | undefined,
      parseOnCreation: boolean | undefined,
    ) => {
      const setStatus = (
        status: UploadQueueStatus,
        progress: number,
        error?: string,
      ) => updateQueueItem(id, { status, progress, error });

      try {
        setStatus("uploading", 30);
        const ret = await uploadDocument([file], parserConfig);
        const isSuccess = ret?.code === 0;
        const documentIds =
          ret?.data?.map((x: any) => x.id).filter(Boolean) ?? [];
        if (documentIds.length > 0) {
          updateQueueItem(id, { documentIds });
        }

        if (!isSuccess) {
          setStatus("failed", 100, ret?.message || "上传失败");
          return ret?.code ?? 500;
        }

        if (parseOnCreation && documentIds.length > 0) {
          setStatus("parsing", 70);
          const parseCode = await runDocumentByIds({ documentIds, run: 1 });
          if (parseCode !== 0) {
            setStatus("failed", 100, "文件已上传，但解析任务未成功提交");
            return parseCode ?? 500;
          }
        }

        setStatus("done", 100);
        return 0;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "上传或解析失败";
        setStatus("failed", 100, message);
        return 500;
      }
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
          tableColumnMode === "manual" &&
          tableColumnRoles &&
          Object.keys(tableColumnRoles).length > 0
        ) {
          parserConfig = {
            table_column_mode: "manual",
            table_column_roles: tableColumnRoles,
          };
        }

        const files = fileList as File[];
        const records = files.map((file, index) => ({
          ...toQueueItem(file, index),
          parseOnCreation,
          parserConfig,
        }));
        setQueue(records);

        const results: number[] = new Array(files.length);
        let nextIndex = 0;
        const worker = async () => {
          while (nextIndex < files.length) {
            const index = nextIndex++;
            results[index] = await uploadOne(
              files[index],
              records[index].id,
              parserConfig,
              parseOnCreation,
            );
          }
        };
        await Promise.all(
          Array.from(
            { length: Math.min(MAX_UPLOAD_CONCURRENCY, files.length) },
            worker,
          ),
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
      updateQueueItem(id, { status: "queued", progress: 0, error: undefined });
      if (item.documentIds?.length) {
        updateQueueItem(id, { status: "parsing", progress: 70 });
        try {
          const parseCode = await runDocumentByIds({
            documentIds: item.documentIds,
            run: 1,
          });
          if (parseCode === 0) {
            updateQueueItem(id, { status: "done", progress: 100 });
          } else {
            updateQueueItem(id, {
              status: "failed",
              progress: 100,
              error: "文件已上传，但解析任务未成功提交",
            });
          }
        } catch (error) {
          updateQueueItem(id, {
            status: "failed",
            progress: 100,
            error: error instanceof Error ? error.message : "解析任务提交失败",
          });
        }
        return;
      }
      await uploadOne(item.file, id, item.parserConfig, item.parseOnCreation);
    },
    [queue, runDocumentByIds, updateQueueItem, uploadOne],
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

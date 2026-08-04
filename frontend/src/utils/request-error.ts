import i18n from "@/locales/config";

export const getRequestErrorMessage = (status?: number, fallback?: string) => {
  const messages: Record<number, string> = {
    400: i18n.t("message.400"),
    401: i18n.t("message.401"),
    403: i18n.t("message.403"),
    404: i18n.t("message.404"),
    413: i18n.t("message.413"),
    422: i18n.t("message.422"),
    429: "请求过于频繁，请稍后重试。",
    500: i18n.t("message.500"),
    502: i18n.t("message.502"),
    503: i18n.t("message.503"),
    504: i18n.t("message.504"),
  };
  return (
    (status && messages[status]) ||
    fallback ||
    i18n.t("message.networkAnomalyDescription")
  );
};

export const isNetworkError = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error || "");
  return /failed to fetch|network error|network request failed|timeout/i.test(
    message,
  );
};

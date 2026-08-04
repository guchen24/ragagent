import { useCallback } from 'react';

export function useOpenDocument() {
  const openDocument = useCallback(() => {
    window.open('/#/agents', '_blank');
  }, []);

  return openDocument;
}

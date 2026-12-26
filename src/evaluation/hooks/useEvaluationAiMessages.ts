import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  listEvaluationAssignmentAiMessages,
  type EvaluationAssignmentAiMessage,
} from "../api";
import {
  evaluationAiMessagesKey,
  isSelfAssessmentFormRequestMessage,
} from "../evaluationAiChatKeys";

const PAGE_SIZE = 15;

const visibleInTimeline = (message: EvaluationAssignmentAiMessage) =>
  !isSelfAssessmentFormRequestMessage(message.content);

export function useEvaluationAiMessages(
  companyId: string,
  assignmentId: string,
  enabled = true,
  pollIntervalMs: number | false = false,
) {
  const queryClient = useQueryClient();
  const baseEnabled = Boolean(companyId && assignmentId && enabled);
  const queryKey = evaluationAiMessagesKey(companyId, assignmentId);

  const [olderItems, setOlderItems] = useState<EvaluationAssignmentAiMessage[]>(
    [],
  );
  const [nextOlderCursor, setNextOlderCursor] = useState<string | null>(null);
  const [noMoreOlder, setNoMoreOlder] = useState(false);
  const [isFetchingOlder, setIsFetchingOlder] = useState(false);

  const latestQuery = useQuery({
    queryKey,
    enabled: baseEnabled,
    queryFn: () =>
      listEvaluationAssignmentAiMessages(companyId, assignmentId, {
        limit: PAGE_SIZE,
      }),
    refetchInterval: pollIntervalMs || false,
  });

  useEffect(() => {
    setOlderItems([]);
    setNextOlderCursor(null);
    setNoMoreOlder(false);
    setIsFetchingOlder(false);
  }, [companyId, assignmentId]);

  useEffect(() => {
    if (noMoreOlder || olderItems.length > 0) return;
    setNextOlderCursor(latestQuery.data?.olderCursor ?? null);
  }, [latestQuery.data?.olderCursor, noMoreOlder, olderItems.length]);

  const fetchOlderPage = useCallback(async () => {
    const before = nextOlderCursor;
    if (!baseEnabled || !before || isFetchingOlder || noMoreOlder) return;
    setIsFetchingOlder(true);
    try {
      const page = await listEvaluationAssignmentAiMessages(
        companyId,
        assignmentId,
        { limit: PAGE_SIZE, before },
      );
      setOlderItems((current) => {
        const seen = new Set(current.map((message) => message.id));
        const merged = [...(page.items ?? [])]
          .filter(visibleInTimeline)
          .filter((message) => message?.id && !seen.has(message.id));
        return [...merged, ...current];
      });
      const next = page.olderCursor ?? null;
      setNextOlderCursor(next);
      if (!next) {
        setNoMoreOlder(true);
      }
    } finally {
      setIsFetchingOlder(false);
    }
  }, [
    assignmentId,
    baseEnabled,
    companyId,
    isFetchingOlder,
    nextOlderCursor,
    noMoreOlder,
  ]);

  const messages = useMemo(() => {
    const newest = (latestQuery.data?.items ?? []).filter(visibleInTimeline);
    if (!olderItems.length) return newest;
    const seen = new Set(olderItems.map((message) => message.id));
    const tail = newest.filter((message) => !seen.has(message.id));
    return [...olderItems, ...tail];
  }, [latestQuery.data?.items, olderItems]);

  const invalidate = useCallback(async () => {
    setOlderItems([]);
    setNextOlderCursor(null);
    setNoMoreOlder(false);
    await queryClient.invalidateQueries({ queryKey });
  }, [queryClient, queryKey]);

  const hasNextPage = !noMoreOlder && Boolean(nextOlderCursor);

  return {
    messages,
    isLoading: baseEnabled && latestQuery.isPending,
    isError: latestQuery.isError,
    error: latestQuery.error,
    hasNextPage,
    isFetchingNextPage: isFetchingOlder,
    fetchNextPage: fetchOlderPage,
    refetch: latestQuery.refetch,
    invalidate,
    conversationId: latestQuery.data?.conversationId,
  };
}

/** @deprecated Use `useEvaluationAiMessages().messages` */
export function flattenAiMessagePages(
  pages: { items: EvaluationAssignmentAiMessage[] }[] | undefined,
) {
  if (!pages?.length) return [];
  const seen = new Set<string>();
  return [...pages]
    .reverse()
    .flatMap((page) => page.items ?? [])
    .filter((message) => {
      if (!message?.id || seen.has(message.id)) return false;
      seen.add(message.id);
      return true;
    });
}
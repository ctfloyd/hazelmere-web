import { useState, useEffect, useCallback } from 'react';
import { apiClient, type ApiError } from '@/lib/api';
import type { Group, GroupProgress, GroupRankPoint } from '@/types/api';

interface UseGroupState<T> {
  data: T | null;
  loading: boolean;
  error: ApiError | Error | null;
}

interface UseGroupResult<T> extends UseGroupState<T> {
  refetch: () => Promise<void>;
}

export function useAllGroups(): UseGroupResult<Group[]> {
  const [state, setState] = useState<UseGroupState<Group[]>>({
    data: null,
    loading: true,
    error: null,
  });

  const fetchData = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const groups = await apiClient.getAllGroups();
      setState({ data: groups, loading: false, error: null });
    } catch (error) {
      setState({ data: null, loading: false, error: error as ApiError });
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  return { ...state, refetch: fetchData };
}

export function useGroupRankHistory(groupId: string | null, days: number): UseGroupResult<GroupRankPoint[]> {
  const [state, setState] = useState<UseGroupState<GroupRankPoint[]>>({
    data: null,
    loading: false,
    error: null,
  });

  const fetchData = useCallback(async () => {
    if (!groupId) {
      setState({ data: null, loading: false, error: null });
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const points = await apiClient.getGroupRankHistory(groupId, days);
      setState({ data: points, loading: false, error: null });
    } catch (error) {
      setState({ data: null, loading: false, error: error as ApiError });
    }
  }, [groupId, days]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  return { ...state, refetch: fetchData };
}

export function useGroupProgress(groupId: string | null, days: number): UseGroupResult<GroupProgress> {
  const [state, setState] = useState<UseGroupState<GroupProgress>>({
    data: null,
    loading: false,
    error: null,
  });

  const fetchData = useCallback(async () => {
    if (!groupId) {
      setState({ data: null, loading: false, error: null });
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const progress = await apiClient.getGroupProgress(groupId, days);
      setState({ data: progress, loading: false, error: null });
    } catch (error) {
      setState({ data: null, loading: false, error: error as ApiError });
    }
  }, [groupId, days]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  return { ...state, refetch: fetchData };
}

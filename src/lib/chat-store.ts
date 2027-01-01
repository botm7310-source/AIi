import { useCallback } from 'react';

import { usePersistentState } from '@/hooks/use-persistent-state';
import type { ChatMessage } from '@/lib/ai';

export type Conversation = {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
};

const CONVERSATIONS_KEY = 'conversations';
const ACTIVE_KEY = 'active_conversation';

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function titleFrom(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return 'محادثة جديدة';
  return clean.length > 34 ? `${clean.slice(0, 34)}…` : clean;
}

/** All conversations, newest first, plus helpers to create / update / delete. */
export function useConversations() {
  const [conversations, setConversations, status] = usePersistentState<Conversation[]>(
    CONVERSATIONS_KEY,
    [],
  );

  const create = useCallback(
    (): Conversation => {
      const now = Date.now();
      const conv: Conversation = {
        id: newId(),
        title: 'محادثة جديدة',
        messages: [],
        createdAt: now,
        updatedAt: now,
      };
      setConversations((prev) => [conv, ...prev]);
      return conv;
    },
    [setConversations],
  );

  const update = useCallback(
    (id: string, patch: Partial<Conversation>) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: Date.now() } : c)),
      );
    },
    [setConversations],
  );

  const remove = useCallback(
    (id: string) => {
      setConversations((prev) => prev.filter((c) => c.id !== id));
    },
    [setConversations],
  );

  const clearAll = useCallback(() => {
    setConversations([]);
  }, [setConversations]);

  return { conversations, setConversations, create, update, remove, clearAll, status };
}

export function useActiveConversation() {
  const [activeId, setActiveId, status] = usePersistentState<string>(ACTIVE_KEY, '');
  return { activeId, setActiveId, status };
}

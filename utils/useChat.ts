import {
  askChat,
  ChatConversation,
  ChatEvent,
  ChatFeedback,
  ChatMessageItem,
  ChatRejectedError,
  ChatSource,
  deleteChatConversation,
  getChatConversation,
  getChatStatus,
  sendChatFeedback,
  stopChatAnswer,
  useChatStatus
} from '@/api/chat';
import {
  getLastConversationId,
  getUnconfirmedAfter,
  saveLastConversationId,
  saveUnconfirmedAfter
} from '@/utils/chatStorage';
import { useDeviceId } from '@/utils/device';
import { isAxiosError } from 'axios';
import { useEffect, useRef, useState } from 'react';

const RECOVER_INTERVAL_MS = 2_000;
/** 서버가 질문을 받았는지 확인하는 횟수 */
const MAX_DELIVERY_CHECKS = 10;
const RECOVERING_MESSAGE = '연결을 다시 확인하고 있어요';
export const FAILURE_MESSAGE = '답변을 만들지 못했어요.';

export interface ChatMessage extends Omit<ChatMessageItem, 'messageId'> {
  key: string;
  /** 서버가 질문을 받기 전에는 없다. */
  messageId?: number;
  errorMessage?: string;
}

/** 학생이 보면서 묻는 공지. 원문 주소를 모르면 url이 없다. */
export interface AskedAnnouncement {
  id: string;
  title: string;
  url?: string;
}

/** 질문할 때 보고 있던 공지. 공지 없이 물었으면 undefined다. */
export const getAskedAnnouncement = (question: ChatMessage): ChatSource | undefined =>
  question?.role === 'USER' ? question.sources.find(({ type }) => type === 'ANNOUNCEMENT') : undefined;

/** 질문을 보낸 결과. 받지 않았으면 학생에게 보여줄 안내를 담는다. */
export type AskResult = { accepted: true } | { accepted: false; message: string };

const toMessages = ({ messages }: ChatConversation): ChatMessage[] =>
  messages.map((message) => ({ ...message, key: `saved-${message.messageId}` }));

/** 대화가 지워졌거나 이 기기의 대화가 아닌 경우 */
const isMissing = (error: unknown) => isAxiosError(error) && error.response?.status === 400;

/**
 * 챗봇 대화. 화면을 떠나거나 연결이 끊겨도 서버는 답변을 끝까지 만들므로,
 * 돌아오면 끝날 때까지 다시 불러온다.
 */
export const useChat = () => {
  const { deviceId } = useDeviceId();
  const { data: status, mutate: refreshStatus } = useChatStatus();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [progress, setProgress] = useState<string | null>(null);
  const [isAnswering, setIsAnswering] = useState(false);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [loadCount, setLoadCount] = useState(0);
  const conversationIdRef = useRef<string | null>(null);
  // 연달아 누르면 화면이 바뀌기 전에 두 번 보낼 수 있어 따로 기록한다.
  const isAnsweringRef = useRef(false);
  /** 화면을 떠나거나 대화를 바꾸면 끊는다. 서버의 답변은 멈추지 않는다. */
  const sessionRef = useRef(new AbortController());
  const localKeyRef = useRef(0);
  /** 앱이 알고 있는 가장 최근 답변. 이보다 새로운 답변이 서버에 있으면 방금 보낸 질문의 답변이다. */
  const latestAnswerIdRef = useRef(0);
  /** 평가를 저장하고 있는 답변과 마지막으로 누른 평가 */
  const ratingsRef = useRef(new Map<number, ChatFeedback | null>());
  const [isRemoving, setIsRemoving] = useState(false);

  const changeAnswering = (next: boolean) => {
    isAnsweringRef.current = next;
    setIsAnswering(next);
    if (!next) setProgress(null);
  };

  const changeConversation = (conversationId: string | null) => {
    conversationIdRef.current = conversationId;
    saveLastConversationId(conversationId);
    saveUnconfirmedAfter(null);
  };

  const updateAnswer = (update: (answer: ChatMessage) => ChatMessage) =>
    setMessages((current) => current.map((message, index) =>
      index === current.length - 1 ? update(message) : message));

  /** 서버가 만들고 있는 답변이 끝날 때까지 대화를 다시 불러온다. */
  const waitForAnswer = async (conversationId: string, signal: AbortSignal) => {
    while (!signal.aborted) {
      try {
        const conversation = await getChatConversation(conversationId);
        if (signal.aborted) return;
        if (conversation.messages.at(-1)?.status !== 'IN_PROGRESS') {
          setMessages(toMessages(conversation));
          return;
        }
      } catch (error) {
        if (signal.aborted) return;
        if (isMissing(error)) {
          changeConversation(null);
          setMessages([]);
          return;
        }
        setProgress(RECOVERING_MESSAGE);
      }
      await new Promise((resolve) => setTimeout(resolve, RECOVER_INTERVAL_MS));
    }
  };

  /**
   * 첫 응답을 받기 전에 끊겼을 때 서버가 질문을 받았는지 확인한다.
   * 받았으면 대화 ID, 받지 않았으면 null, 끝내 연결하지 못했으면 undefined다.
   */
  const findDelivered = async (signal: AbortSignal): Promise<string | null | undefined> => {
    for (let count = 0; count < MAX_DELIVERY_CHECKS && !signal.aborted; count += 1) {
      try {
        const { latestAnswer } = await getChatStatus();
        if (!latestAnswer || latestAnswer.messageId <= latestAnswerIdRef.current) return null;
        latestAnswerIdRef.current = latestAnswer.messageId;
        return latestAnswer.conversationId;
      } catch {
        if (signal.aborted) return undefined;
        setProgress(RECOVERING_MESSAGE);
      }
      await new Promise((resolve) => setTimeout(resolve, RECOVER_INTERVAL_MS));
    }
    return undefined;
  };

  useEffect(() => {
    if (!deviceId) return;
    const session = new AbortController();
    sessionRef.current = session;
    const { signal } = session;

    const load = async () => {
      setLoadState('loading');
      try {
        const [{ inProgress, latestAnswer }, savedId, unconfirmedAfter] = await Promise.all([
          getChatStatus(), getLastConversationId(), getUnconfirmedAfter()
        ]);
        // 새 대화의 ID를 받기 전에 떠났으면 그 뒤에 생긴 답변으로 대화를 찾는다.
        const unconfirmedId = unconfirmedAfter !== null && latestAnswer && latestAnswer.messageId > unconfirmedAfter
          ? latestAnswer.conversationId : null;
        const conversationId = inProgress?.conversationId ?? savedId ?? unconfirmedId;
        if (signal.aborted) return;
        latestAnswerIdRef.current = latestAnswer?.messageId ?? 0;
        if (!conversationId) {
          setLoadState('ready');
          return;
        }
        const conversation = await getChatConversation(conversationId);
        if (signal.aborted) return;
        changeConversation(conversationId);
        setMessages(toMessages(conversation));
        setLoadState('ready');
        if (conversation.messages.at(-1)?.status === 'IN_PROGRESS') {
          changeAnswering(true);
          await waitForAnswer(conversationId, signal);
          if (signal.aborted) return;
          changeAnswering(false);
          refreshStatus();
        }
      } catch (error) {
        if (signal.aborted) return;
        if (isMissing(error)) {
          changeConversation(null);
          setLoadState('ready');
          return;
        }
        setLoadState('failed');
      }
    };

    load();
    return () => sessionRef.current.abort();
  }, [deviceId, loadCount]);

  const handleEvent = (event: ChatEvent) => {
    switch (event.type) {
      case 'created':
        changeConversation(event.conversationId);
        latestAnswerIdRef.current = event.messageId;
        updateAnswer((answer) => ({ ...answer, messageId: event.messageId }));
        break;
      case 'status':
        setProgress(event.message);
        break;
      case 'delta':
        setProgress(null);
        updateAnswer((answer) => ({ ...answer, content: answer.content + event.text }));
        break;
      case 'sources':
        updateAnswer((answer) => ({ ...answer, sources: event.sources }));
        break;
      case 'done':
        updateAnswer((answer) => ({ ...answer, status: event.status }));
        break;
      case 'error':
        updateAnswer((answer) => ({ ...answer, status: 'FAILED', errorMessage: event.message }));
        break;
    }
  };

  const ask = async (content: string, announcement?: AskedAnnouncement): Promise<AskResult> => {
    if (!deviceId || isAnsweringRef.current) return { accepted: false, message: '잠시 후 다시 질문해 주세요.' };
    const { signal } = sessionRef.current;
    const localKey = `local-${localKeyRef.current++}`;
    let conversationId: string | null | undefined = null;
    changeAnswering(true);
    if (!conversationIdRef.current) saveUnconfirmedAfter(latestAnswerIdRef.current);
    const asked: ChatSource[] = announcement ? [{
      type: 'ANNOUNCEMENT',
      title: announcement.title,
      campus: null,
      id: announcement.id,
      url: announcement.url ?? null,
      date: null
    }] : [];
    setMessages([
      ...messages,
      { key: `${localKey}-question`, role: 'USER', status: 'COMPLETED', content, sources: asked, feedback: null },
      { key: `${localKey}-answer`, role: 'ASSISTANT', status: 'IN_PROGRESS', content: '', sources: [], feedback: null }
    ]);
    // 그동안 이전 답변을 평가했을 수 있어 목록을 되돌리지 않고 이번에 넣은 것만 뺀다.
    const removeUnsent = () =>
      setMessages((current) => current.filter(({ key }) => !key.startsWith(`${localKey}-`)));

    try {
      await askChat({
        deviceId,
        conversationId: conversationIdRef.current,
        content,
        announcementId: announcement?.id,
        signal,
        onEvent: (event) => {
          if (signal.aborted) return;
          if (event.type === 'created') conversationId = event.conversationId;
          handleEvent(event);
        }
      });
      return { accepted: true };
    } catch (error) {
      if (signal.aborted) return { accepted: true };
      if (error instanceof ChatRejectedError) {
        removeUnsent();
        return { accepted: false, message: error.message };
      }
      // 첫 응답을 받기 전에 끊겼으면 서버가 질문을 받았는지 확인한다.
      conversationId ??= await findDelivered(signal);
      if (signal.aborted) return { accepted: true };
      if (!conversationId) {
        removeUnsent();
        return {
          accepted: false,
          message: conversationId === null
            ? '질문을 보내지 못했어요. 인터넷 연결을 확인하고 잠시 후 다시 시도해 주세요.'
            : '질문이 전달됐는지 확인하지 못했어요. 인터넷 연결을 확인해 주세요.'
        };
      }
      changeConversation(conversationId);
      await waitForAnswer(conversationId, signal);
      return { accepted: true };
    } finally {
      if (!signal.aborted) {
        changeAnswering(false);
        refreshStatus();
      }
    }
  };

  /** 서버가 답변을 멈추면 답변을 받던 쪽에서 화면을 바꾼다. */
  const stop = async () => {
    const messageId = messages.at(-1)?.messageId;
    if (messageId) await stopChatAnswer(messageId);
  };

  /** 누르자마자 바꿔 보여주고, 저장하지 못하면 되돌린다. 저장하는 중에 다시 누르면 끝난 뒤에 마지막 평가를 저장한다. */
  const rate = async (messageId: number, feedback: ChatFeedback | null) => {
    const ratings = ratingsRef.current;
    const change = (next: ChatFeedback | null) =>
      setMessages((current) => current.map((message) =>
        message.messageId === messageId ? { ...message, feedback: next } : message));
    const isSaving = ratings.has(messageId);
    ratings.set(messageId, feedback);
    change(feedback);
    if (isSaving) return;

    let saved = messages.find((message) => message.messageId === messageId)?.feedback ?? null;
    try {
      for (let next = feedback; next !== saved; next = ratings.get(messageId) ?? null) {
        await sendChatFeedback(messageId, next);
        saved = next;
      }
    } catch (error) {
      change(saved);
      throw error;
    } finally {
      ratings.delete(messageId);
    }
  };

  const startNew = () => {
    sessionRef.current.abort();
    sessionRef.current = new AbortController();
    changeConversation(null);
    setMessages([]);
    changeAnswering(false);
  };

  const remove = async () => {
    const conversationId = conversationIdRef.current;
    setIsRemoving(true);
    try {
      if (conversationId) {
        await deleteChatConversation(conversationId).catch((error) => {
          if (!isMissing(error)) throw error;
        });
      }
      startNew();
    } finally {
      setIsRemoving(false);
    }
    refreshStatus();
  };

  return {
    messages,
    progress,
    isAnswering,
    isRemoving,
    loadState,
    status,
    canStop: isAnswering && messages.at(-1)?.messageId !== undefined,
    ask,
    stop,
    rate,
    startNew,
    remove,
    reload: () => setLoadCount((count) => count + 1)
  };
};

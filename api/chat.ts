import { useDeviceId } from '@/utils/device';
import http, { API_URL, extractBodyFromResponse } from '@/utils/http';
import { fetch } from 'expo/fetch';
import useSWR from 'swr';

/** 서버의 ChatMessageStatus와 맞춘다. */
export type ChatMessageStatus = 'IN_PROGRESS' | 'COMPLETED' | 'STOPPED' | 'FAILED';

/** 서버의 Campus와 맞춘다. */
export type ChatSourceCampus = 'ALL' | 'SINGWAN' | 'CHEONAN' | 'YESAN';

/** 답변에 사용한 앱 화면. 화면을 여는 데 필요 없는 값은 null이다. */
export interface ChatSource {
  type: 'MEAL' | 'SHUTTLE' | 'SCHEDULE' | 'ANNOUNCEMENT' | 'DEPARTMENT_HOMEPAGE' | 'DEPARTMENT_SELECT'
    | 'PLACE' | 'WEBSITE' | 'CLUB';
  title: string;
  campus: ChatSourceCampus | null;
  id: string | null;
  url: string | null;
  date: string | null;
}

/** 답변에 대한 평가. 서버의 ChatFeedback과 맞춘다. */
export type ChatFeedback = 'GOOD' | 'BAD';

export interface ChatMessageItem {
  messageId: number;
  role: 'USER' | 'ASSISTANT';
  status: ChatMessageStatus;
  content: string;
  /** 답변에 사용한 앱 화면. 질문이면 학생이 질문할 때 보고 있던 공지 */
  sources: ChatSource[];
  /** 평가하지 않았으면 null */
  feedback: ChatFeedback | null;
}

export interface ChatConversation {
  conversationId: string;
  messages: ChatMessageItem[];
}

export interface ChatStatus {
  available: boolean;
  dailyQuestions: number;
  /** 오늘 남은 횟수 */
  remainingQuestions: number | null;
  /** 만들고 있는 답변. 없으면 null */
  inProgress: { conversationId: string; messageId: number } | null;
  /** 가장 최근 답변. 없으면 null */
  latestAnswer: { conversationId: string; messageId: number } | null;
}

export type ChatEvent =
  | { type: 'created'; conversationId: string; messageId: number }
  | { type: 'status'; message: string }
  | { type: 'delta'; text: string }
  | { type: 'sources'; sources: ChatSource[] }
  | { type: 'done'; status: ChatMessageStatus }
  | { type: 'error'; message: string };

/** 서버가 질문을 받지 않은 경우. message는 학생에게 보여줄 안내다. */
export class ChatRejectedError extends Error {
}

const STATUS_URI = '/api/chat/status';
// 서버는 답변이 없는 동안에도 10초마다 신호를 보낸다. 이보다 오래 조용하면 끊긴 것으로 본다.
const SILENCE_TIMEOUT_MS = 25_000;

const getStatus = async (uri: string) => extractBodyFromResponse<ChatStatus>(await http.get<ChatStatus>(uri));

/** 챗봇을 쓸 수 있는지와 오늘 남은 횟수. 서버에 챗봇이 없으면 값이 없다. */
export const useChatStatus = () => {
  const { deviceId } = useDeviceId();
  return useSWR(deviceId ? [STATUS_URI, deviceId] : null, ([uri]) => getStatus(uri), { errorRetryCount: 2 });
};

export const getChatStatus = () => getStatus(STATUS_URI);

export const getChatConversation = async (conversationId: string) =>
  extractBodyFromResponse<ChatConversation>(
    await http.get<ChatConversation>(`/api/chat/conversations/${conversationId}`)
  );

export const deleteChatConversation = (conversationId: string) =>
  http.delete<void>(`/api/chat/conversations/${conversationId}`);

/** @param feedback 평가를 취소하면 null */
export const sendChatFeedback = (messageId: number, feedback: ChatFeedback | null) =>
  http.put<void, { feedback: ChatFeedback | null }>(`/api/chat/messages/${messageId}/feedback`, { feedback });

export const stopChatAnswer = (messageId: number) =>
  http.post<void, undefined>(`/api/chat/messages/${messageId}/stop`);

const parseEvent = (block: string): ChatEvent | null => {
  let type = '';
  const data: string[] = [];
  for (const line of block.split(/\r?\n/)) {
    if (line.startsWith('event:')) type = line.slice(6).trim();
    if (line.startsWith('data:')) data.push(line.slice(5));
  }
  // 이름이 없는 것은 연결을 유지하려고 보내는 빈 신호다.
  return type && data.length > 0 ? { ...JSON.parse(data.join('\n')), type } : null;
};

interface AskOptions {
  deviceId: string;
  /** 이어서 질문할 대화. 새 대화면 null */
  conversationId: string | null;
  content: string;
  /** 보면서 묻는 공지 */
  announcementId?: string;
  signal: AbortSignal;
  onEvent: (event: ChatEvent) => void;
}

/**
 * 질문을 보내고 답변을 조각으로 받는다. axios는 응답을 나눠 받지 못해 expo/fetch를 쓴다.
 * 연결이 끊겨도 서버는 답변을 끝까지 만들므로, 오류가 나면 대화를 다시 불러와야 한다.
 */
export const askChat = async ({
  deviceId, conversationId, content, announcementId, signal, onEvent
}: AskOptions) => {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener('abort', abort);
  let silenceTimer = setTimeout(abort, SILENCE_TIMEOUT_MS);
  const keepAlive = () => {
    clearTimeout(silenceTimer);
    silenceTimer = setTimeout(abort, SILENCE_TIMEOUT_MS);
  };

  try {
    const response = await fetch(`${API_URL}/api/chat/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream', 'Device-Id': deviceId },
      body: JSON.stringify({ conversationId, content, announcementId }),
      signal: controller.signal
    });
    // 서버가 질문을 받은 뒤 중간에서 끊겨도 5xx가 올 수 있어, 거절로 보지 않고 질문을 받았는지 확인하게 한다.
    if (response.status >= 500) throw new Error(`서버 오류 ${response.status}`);
    if (!response.ok || !response.body) {
      const message = response.status === 400 ? (await response.text()).trim() : '';
      throw new ChatRejectedError(message || '질문을 보내지 못했어요. 잠시 후 다시 시도해 주세요.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      keepAlive();
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() ?? '';
      for (const block of blocks) {
        const event = parseEvent(block);
        if (!event) continue;
        onEvent(event);
        if (event.type === 'done' || event.type === 'error') return;
      }
    }
    throw new Error('답변을 다 받기 전에 연결이 끊겼습니다.');
  } finally {
    clearTimeout(silenceTimer);
    signal.removeEventListener('abort', abort);
  }
};

import { getData, removeData, storeData } from '@/utils/storage';

const CONSENT_KEY = 'chatConsentVersion';
const CONVERSATION_KEY = 'chatConversationId';
const UNCONFIRMED_KEY = 'chatUnconfirmedAfter';
const AVAILABLE_KEY = 'chatAvailable';
/** 동의 내용이 바뀌면 올린다. 이전 내용에 동의한 학생에게 다시 묻는다. */
const CONSENT_VERSION = '5';

export const getChatConsent = async () => (await getData(CONSENT_KEY)) === CONSENT_VERSION;

export const acceptChatConsent = () => storeData(CONSENT_KEY, CONSENT_VERSION);

/** 화면을 다시 열었을 때 이어서 보여줄 대화 */
export const getLastConversationId = () => getData(CONVERSATION_KEY);

export const saveLastConversationId = (conversationId: string | null) =>
  conversationId ? storeData(CONVERSATION_KEY, conversationId) : removeData(CONVERSATION_KEY);

/**
 * 새 대화의 첫 질문을 보내기 직전의 가장 최근 답변. 대화 ID를 받기 전에 화면을 떠났으면 남아 있으므로,
 * 이보다 새로운 답변이 서버에 있으면 그 질문의 답변이다. 없으면 null이다.
 */
export const getUnconfirmedAfter = async () => {
  const messageId = await getData(UNCONFIRMED_KEY);
  return messageId ? Number(messageId) : null;
};

export const saveUnconfirmedAfter = (messageId: number | null) =>
  messageId === null ? removeData(UNCONFIRMED_KEY) : storeData(UNCONFIRMED_KEY, String(messageId));

/** 마지막으로 확인했을 때 챗봇이 열려 있었는지. 앱을 켰을 때 서버의 응답을 기다리지 않고 입구를 보여주는 데 쓴다. */
export const getLastChatAvailable = async () => (await getData(AVAILABLE_KEY)) === 'true';

export const saveLastChatAvailable = (available: boolean) => storeData(AVAILABLE_KEY, String(available));

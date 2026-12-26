import { getData, removeData, storeData } from '@/utils/storage';

const CONSENT_KEY = 'chatConsentVersion';
const CONVERSATION_KEY = 'chatConversationId';
/** 동의 내용이 바뀌면 올린다. 이전 내용에 동의한 학생에게 다시 묻는다. */
const CONSENT_VERSION = '3';

export const getChatConsent = async () => (await getData(CONSENT_KEY)) === CONSENT_VERSION;

export const acceptChatConsent = () => storeData(CONSENT_KEY, CONSENT_VERSION);

/** 화면을 다시 열었을 때 이어서 보여줄 대화 */
export const getLastConversationId = () => getData(CONVERSATION_KEY);

export const saveLastConversationId = (conversationId: string | null) =>
  conversationId ? storeData(CONVERSATION_KEY, conversationId) : removeData(CONVERSATION_KEY);

import { getData, removeData, storeData } from '@/utils/storage';

const CONSENT_KEY = 'chatConsentVersion';
const CONVERSATION_KEY = 'chatConversationId';
const AVAILABLE_KEY = 'chatAvailable';
/** 동의 내용이 바뀌면 올린다. 이전 내용에 동의한 학생에게 다시 묻는다. */
const CONSENT_VERSION = '5';

export const getChatConsent = async () => (await getData(CONSENT_KEY)) === CONSENT_VERSION;

export const acceptChatConsent = () => storeData(CONSENT_KEY, CONSENT_VERSION);

/** 화면을 다시 열었을 때 이어서 보여줄 대화 */
export const getLastConversationId = () => getData(CONVERSATION_KEY);

export const saveLastConversationId = (conversationId: string | null) =>
  conversationId ? storeData(CONVERSATION_KEY, conversationId) : removeData(CONVERSATION_KEY);

/** 마지막으로 확인했을 때 챗봇이 열려 있었는지. 앱을 켰을 때 서버의 응답을 기다리지 않고 입구를 보여주는 데 쓴다. */
export const getLastChatAvailable = async () => (await getData(AVAILABLE_KEY)) === 'true';

export const saveLastChatAvailable = (available: boolean) => storeData(AVAILABLE_KEY, String(available));

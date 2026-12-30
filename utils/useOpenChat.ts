import { useChatStatus } from '@/api/chat';
import { FeatureOpenFrom, logFeatureOpen } from '@/constants/features';
import { AskedAnnouncement } from '@/utils/useChat';
import { useNavigation, useRouter } from 'expo-router';
import { Keyboard } from 'react-native';

interface OpenChatParams {
  from: FeatureOpenFrom;
  /** 입력창에 채울 질문 */
  question?: string;
  /** 이어서 물어볼 공지 */
  announcement?: AskedAnnouncement;
}

/** 다른 화면에서 챗봇을 연다. 챗봇을 쓸 수 없거나 오늘 질문을 다 썼으면 null이므로 버튼을 숨긴다. */
export const useOpenChat = () => {
  const router = useRouter();
  const navigation = useNavigation();
  const { data: status } = useChatStatus();

  if (!status?.available || status.remainingQuestions === 0) return null;

  return ({ from, question = '', announcement }: OpenChatParams) => {
    Keyboard.dismiss();
    logFeatureOpen('/chat', from);
    const href = {
      pathname: '/chat',
      params: {
        question,
        announcementId: announcement?.id ?? '',
        announcementTitle: announcement?.title ?? '',
        announcementUrl: announcement?.url ?? '',
        // 같은 내용으로 다시 들어와도 채팅 화면에 반영하도록 매번 바뀌는 값을 함께 넘긴다.
        at: String(Date.now())
      }
    } as const;
    // 챗봇의 답변 카드로 들어온 화면이면 대화 화면이 두 개 쌓이지 않게 원래 대화로 돌아간다.
    const isChatOpen = navigation.getState()?.routes.some(({ name }) => name === 'chat/index');
    if (isChatOpen) {
      router.dismissTo(href);
    } else {
      router.navigate(href);
    }
  };
};

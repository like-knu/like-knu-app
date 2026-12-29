// 토스페이스 원본 SVG는 라이선스에 따라 수정하지 않고 사용한다. (assets/emojis/LICENSE.txt)
import BellEmoji from '@/assets/emojis/bell.svg';
import BentoEmoji from '@/assets/emojis/bento.svg';
import CalendarEmoji from '@/assets/emojis/calendar.svg';
import GameEmoji from '@/assets/emojis/game.svg';
import GraduationCapEmoji from '@/assets/emojis/graduation-cap.svg';
import NoodlesEmoji from '@/assets/emojis/noodles.svg';
import SpeechEmoji from '@/assets/emojis/speech.svg';
import MapIcon from '@/assets/icons/blue-map.svg';
import WebsiteIcon from '@/assets/icons/browser-window.svg';
import ChatbotIcon from '@/assets/icons/chatbot.svg';
import GuitarIcon from '@/assets/icons/guitar.svg';
import { getAnalytics, logEvent } from '@react-native-firebase/analytics';
import { Href } from 'expo-router';
import { ComponentType } from 'react';
import { SvgProps } from 'react-native-svg';

export interface Feature {
  name: string;
  Icon: ComponentType<SvgProps>;
  href: Href;
  /** 전체 페이지에 NEW를 표시한다. 그다음 버전을 낼 때 지운다. */
  isNew?: boolean;
  /** 전체 페이지에 베타를 표시한다. */
  isBeta?: boolean;
}

/** 서버에서 챗봇을 닫으면 화면에서 이 기능을 숨긴다. */
export const CHATBOT_HREF: Href = '/chat';

const CAMPUS_MAP: Feature = { name: '캠퍼스 맵', Icon: MapIcon, href: '/campus-map', isNew: true };
const RESTAURANT_MAP: Feature = { name: '맛집지도', Icon: NoodlesEmoji, href: '/restaurant-map' };
const UNIV_CLUB: Feature = { name: '동아리', Icon: GuitarIcon, href: '/univ-club' };
const WEBSITES: Feature = { name: '학교 사이트', Icon: WebsiteIcon, href: '/websites' };

/** 홈에 보여줄 기능. '전체'와 함께 한 줄에 들어가도록 4개만 둔다. */
export const HOME_FEATURES: Feature[] = [CAMPUS_MAP, WEBSITES, RESTAURANT_MAP, UNIV_CLUB];

/** 전체 페이지에 보여줄 기능. 새 기능은 여기에 추가한다. */
export const FEATURE_SECTIONS: { title: string; features: Feature[] }[] = [
  {
    title: '캠퍼스 생활',
    features: [
      { name: '챗봇', Icon: ChatbotIcon, href: CHATBOT_HREF, isBeta: true },
      CAMPUS_MAP,
      { name: '라운지', Icon: SpeechEmoji, href: '/lounge', isNew: true },
      RESTAURANT_MAP,
      UNIV_CLUB,
      { name: '식판 쌓기', Icon: GameEmoji, href: '/tray-stacking', isNew: true }
    ]
  },
  {
    title: '학교 정보',
    features: [
      WEBSITES,
      { name: '학사일정', Icon: CalendarEmoji, href: '/calendar' }
    ]
  }
];

export const ALARM_FEATURES: Feature[] = [
  { name: '학과 공지 알림', Icon: GraduationCapEmoji, href: '/department' },
  { name: '식당메뉴 알림', Icon: BentoEmoji, href: '/meal-alarm' },
  { name: '학사일정 알림', Icon: CalendarEmoji, href: '/schedule-alarm' },
  { name: '키워드 알림', Icon: BellEmoji, href: '/keyword' }
];

export type SearchFrom = 'announcement_search' | 'calendar_search' | 'website_search';

/** 기능을 누른 곳. 이용 기록에 남긴다. 검색은 결과가 있을 때 누른 것을 구분한다. */
export type FeatureOpenFrom = 'home' | 'all' | 'announcement_details' | SearchFrom | `${SearchFrom}_results`;

/** 홈에 둘 기능을 이용 기록으로 고를 수 있도록 어디에서 눌렀는지 함께 남긴다. */
export const logFeatureOpen = (href: Href, from: FeatureOpenFrom) => {
  logEvent(getAnalytics(), 'feature_open', { feature: String(href), from });
};

import { useBookmarkAnnouncements } from '@/api/announcement';
import { ChatSource } from '@/api/chat';
import BentoEmoji from '@/assets/emojis/bento.svg';
import CalendarEmoji from '@/assets/emojis/calendar.svg';
import GraduationCapEmoji from '@/assets/emojis/graduation-cap.svg';
import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import AssignmentIcon from '@/assets/icons/assignment.svg';
import MapIcon from '@/assets/icons/blue-map.svg';
import WebsiteIcon from '@/assets/icons/browser-window.svg';
import BusIcon from '@/assets/icons/bus-front.svg';
import GuitarIcon from '@/assets/icons/guitar.svg';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { BusType } from '@/constants/bus';
import { campusName } from '@/constants/campus';
import colors from '@/constants/colors';
import { showToast } from '@/utils/toast';
import { openWebPage } from '@/utils/webPage';
import { getAnalytics, logEvent } from '@react-native-firebase/analytics';
import { useRouter } from 'expo-router';
import { ComponentType } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SvgProps } from 'react-native-svg';

const ICONS: Record<ChatSource['type'], ComponentType<SvgProps>> = {
  MEAL: BentoEmoji,
  SHUTTLE: BusIcon,
  SCHEDULE: CalendarEmoji,
  ANNOUNCEMENT: AssignmentIcon,
  DEPARTMENT_HOMEPAGE: GraduationCapEmoji,
  DEPARTMENT_SELECT: GraduationCapEmoji,
  PLACE: MapIcon,
  WEBSITE: WebsiteIcon,
  CLUB: GuitarIcon
};

/** 답변에 사용한 앱 화면으로 이동하는 목록 */
const SourceList = ({ sources }: { sources: ChatSource[] }) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const router = useRouter();
  const { campus } = useCampus();
  const { data: bookmarks } = useBookmarkAnnouncements();
  // 나중에 서버에 새로운 종류가 추가되어도 이 버전의 앱에서 오류가 나지 않게 한다.
  const known = sources.filter(({ type }) => type in ICONS);
  if (known.length === 0) return null;

  /** 식단과 셔틀버스 화면은 선택한 캠퍼스만 보여주므로, 다른 캠퍼스면 이동하지 않고 알려준다. */
  const isOtherCampus = (source: ChatSource) =>
    source.campus !== null && source.campus !== 'ALL' && campus !== null && source.campus !== campusName[campus].value;

  const open = (source: ChatSource) => {
    logEvent(getAnalytics(), 'chat_source_open', { source: source.type });
    if ((source.type === 'MEAL' || source.type === 'SHUTTLE') && isOtherCampus(source)) {
      showToast('더보기에서 캠퍼스를 바꾸면 볼 수 있어요.', theme);
      return;
    }
    switch (source.type) {
      case 'MEAL':
        router.dismissTo('/meal');
        break;
      case 'SHUTTLE':
        router.dismissTo({ pathname: '/bus', params: { type: BusType.SHUTTLE, at: String(Date.now()) } });
        break;
      case 'SCHEDULE':
        router.push('/calendar');
        break;
      case 'DEPARTMENT_SELECT':
        router.push('/department/select');
        break;
      case 'DEPARTMENT_HOMEPAGE':
        if (source.url) openWebPage(source.url, '학과 홈페이지를 열지 못했어요.');
        break;
      case 'PLACE':
        router.push({ pathname: '/campus-map', params: { placeId: source.id ?? '' } });
        break;
      case 'WEBSITE':
        // 증명서 발급처럼 주소 없이 안내만 있는 사이트는 학교 사이트 화면에서 안내를 연다.
        if (source.url) openWebPage(source.url, '사이트를 열지 못했어요.');
        else router.push({ pathname: '/websites', params: { noticeId: source.id ?? '' } });
        break;
      case 'CLUB':
        router.push({ pathname: '/univ-club', params: { clubId: source.id ?? '' } });
        break;
      case 'ANNOUNCEMENT':
        if (!source.url) return;
        router.push({
          pathname: '/announcement/details',
          params: {
            url: source.url,
            id: source.id ?? '',
            title: source.title,
            isBookmark: String(bookmarks?.some(({ announcementId }) => announcementId === source.id) ?? false),
            isAd: 'false'
          }
        });
        break;
    }
  };

  return (
    <View style={styles.container}>
      {known.map((source, index) => {
        const Icon = ICONS[source.type];
        return (
          <Pressable
            key={`${source.type}-${source.id ?? source.url ?? source.title}-${index}`}
            onPress={() => open(source)}
            accessibilityRole="link"
            style={({ pressed }) => [
              styles.item,
              { backgroundColor: pressed ? palette.press : palette.background }
            ]}
          >
            <Icon
              width={20}
              height={20}
              {...((source.type === 'SHUTTLE' || source.type === 'ANNOUNCEMENT') && { fill: palette.blue })}
            />
            <View style={styles.text}>
              <FontText fontWeight="600" style={styles.title} numberOfLines={2}>{source.title}</FontText>
              {source.date && (
                <FontText style={[styles.date, { color: palette.gray100 }]}>
                  {source.date.replaceAll('-', '.')}
                </FontText>
              )}
            </View>
            <ArrowRightIcon width={14} height={14} fill={palette.gray200} />
          </Pressable>
        );
      })}
    </View>
  );
};

export default SourceList;

const styles = StyleSheet.create({
  container: {
    gap: 6
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 10
  },
  text: {
    flex: 1,
    gap: 2
  },
  title: {
    fontSize: 14,
    lineHeight: 19
  },
  date: {
    fontSize: 12
  }
});

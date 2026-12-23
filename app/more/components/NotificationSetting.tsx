import { useKeywords } from '@/api/keyword';
import { useMealAlarm } from '@/api/mealAlarm';
import { useNotificationStatus } from '@/api/notification';
import { useScheduleAlarm } from '@/api/scheduleAlarm';
import LoungeNotificationRow from '@/app/more/components/LoungeNotificationRow';
import SettingRow from '@/app/more/components/SettingRow';
import BellIcon from '@/assets/icons/bell.svg';
import CalendarIcon from '@/assets/icons/calendar.svg';
import RestaurantIcon from '@/assets/icons/restaurant.svg';
import { useRouter } from 'expo-router';

const NotificationSetting = () => {
  const router = useRouter();
  const { data: keywordStatus } = useNotificationStatus();
  const { data: keywords } = useKeywords();
  const { data: mealAlarm } = useMealAlarm();
  const { data: scheduleAlarm } = useScheduleAlarm();

  // 불러오지 못했을 때 꺼진 것으로 오해하지 않도록 상태를 표시하지 않는다.
  const keywordValue = keywordStatus && keywords
    ? keywordStatus.turnOn ? `키워드 ${keywords.length}개` : '꺼짐'
    : undefined;
  const mealValue = mealAlarm
    ? mealAlarm.mealTypes.length > 0 ? '켜짐' : '꺼짐'
    : undefined;
  const scheduleValue = scheduleAlarm
    ? scheduleAlarm.timings.length > 0 ? '켜짐' : '꺼짐'
    : undefined;

  return (
    <>
      <SettingRow icon={BellIcon} label="키워드 알림" value={keywordValue} onPress={() => router.push('/keyword')} />
      <SettingRow icon={RestaurantIcon} label="식당메뉴 알림" value={mealValue} onPress={() => router.push('/meal-alarm')} />
      <SettingRow icon={CalendarIcon} label="학사일정 알림" value={scheduleValue} onPress={() => router.push('/schedule-alarm')} />
      <LoungeNotificationRow />
    </>
  );
};

export default NotificationSetting;

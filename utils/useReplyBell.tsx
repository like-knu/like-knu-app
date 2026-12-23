import BellSlashIcon from '@/assets/icons/bell-slash.svg';
import BellIcon from '@/assets/icons/bell.svg';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import colors, { campusColors } from '@/constants/colors';
import { useLoungeReplyNotification } from '@/utils/loungePush';
import { showToast } from '@/utils/toast';
import * as Haptics from 'expo-haptics';
import { Platform, Pressable } from 'react-native';

/** 라운지 화면 오른쪽 위의 답글 알림 버튼과, 같은 설정을 바꾸는 함수 */
export const useReplyBell = () => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const palette = colors[theme];
  const accentColor = campus ? campusColors[campus] : palette.blue;
  const { isLoaded, isOn, isSaving, change } = useLoungeReplyNotification();

  const turnOnOrOff = async (turnOn: boolean) => {
    if (await change(turnOn)) {
      showToast(turnOn ? '답글이 달리면 알려드릴게요.' : '답글 알림을 껐어요.', theme);
    }
  };

  const NotificationIcon = isOn ? BellIcon : BellSlashIcon;
  // 설정을 불러오기 전에는 꺼진 것으로 오해하지 않도록 표시하지 않는다.
  const replyBell = isLoaded ? (
    <Pressable
      onPress={() => {
        if (Platform.OS === 'ios') Haptics.selectionAsync();
        turnOnOrOff(!isOn);
      }}
      disabled={isSaving}
      hitSlop={12}
      accessibilityRole="switch"
      accessibilityLabel="답글 알림"
      accessibilityState={{ checked: isOn, disabled: isSaving }}
    >
      <NotificationIcon width={24} height={24} fill={isOn ? accentColor : palette.gray200} />
    </Pressable>
  ) : null;

  return { replyBell, turnOnReplyNotification: () => turnOnOrOff(true) };
};

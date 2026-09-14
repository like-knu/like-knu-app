import { useUnreadNotification } from '@/api/notification';
import BellIcon from '@/assets/icons/bell.svg';
import GrayIconDark from '@/assets/icons/gray-icon-dark.svg'
import GrayIconLight from '@/assets/icons/gray-icon-light.svg'
import TabHeader from '@/common/components/TabHeader';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { campusName } from '@/constants/campus';
import colors, { campusColors } from '@/constants/colors';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

const HomeHeader = () => {
  const { theme } = useTheme();
  const router = useRouter();
  const { campus } = useCampus();
  const { data: unreadData } = useUnreadNotification();
  const hasUnread = unreadData?.hasUnread ?? false;

  return (
    <TabHeader>
      <Pressable style={styles.title} onPress={() => router.navigate('/more')}>
        {theme === 'light' ? <GrayIconLight width={34} height={34} /> : <GrayIconDark width={34} height={34} />}
        {campus && <FontText fontWeight="700" style={[styles.campus, { color: campusColors[campus] }]}>
          {campusName[campus].name}
        </FontText>}
      </Pressable>
      <Pressable style={styles.bellPressable} onPress={() => router.push('/notification')}>
        <BellIcon width={22} height={22} fill={colors[theme].gray200} />
        {hasUnread && <View style={[styles.badge, { backgroundColor: colors[theme].red }]} />}
      </Pressable>
    </TabHeader>
  );
};

export default HomeHeader;

const styles = StyleSheet.create({
  title: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  campus: {
    fontSize: 24,
    marginLeft: -2
  },
  bellPressable: {
    padding: 8
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4
  }
});

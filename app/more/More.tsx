import { useMyDepartment } from '@/api/department';
import CampusSetting from '@/app/more/components/CampusSetting';
import NotificationSetting from '@/app/more/components/NotificationSetting';
import SettingRow from '@/app/more/components/SettingRow';
import SettingSection from '@/app/more/components/SettingSection';
import ThemeSetting from '@/app/more/components/ThemeSetting';
import DepartmentIcon from '@/assets/icons/book-bookmark.svg';
import BookmarkIcon from '@/assets/icons/bookmark-fill.svg';
import ChatIcon from '@/assets/icons/chat-fill.svg';
import PrivacyIcon from '@/assets/icons/info-circle-fill.svg';
import StarIcon from '@/assets/icons/star.svg';
import BlockedIcon from '@/assets/icons/x-circle.svg';
import PageLayout from '@/common/components/PageLayout';
import TabHeader from '@/common/components/TabHeader';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { OPEN_CHAT_URL, PRIVACY_POLICY_URL } from '@/constants/link';
import { useBlockedLoungeAuthors } from '@/utils/loungeStorage';
import { useTabBarInset } from '@/utils/tabBar';
import { openWebPage } from '@/utils/webPage';
import * as Application from 'expo-application';
import { useRouter } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

const More = () => {
  const { theme } = useTheme();
  const router = useRouter();
  const tabBarInset = useTabBarInset();
  const { blockedAuthors } = useBlockedLoungeAuthors();
  const { data: myDepartment } = useMyDepartment();
  // 불러오지 못했을 때 고르지 않은 것으로 오해하지 않도록 상태를 표시하지 않는다.
  const departmentValue = myDepartment && (
    !myDepartment.department ? '학과 선택하기'
      : myDepartment.department.collecting ? `알림 ${myDepartment.notification ? '켜짐' : '꺼짐'}` : undefined
  );

  return (
    <PageLayout edges={['top']} style={{ backgroundColor: colors[theme].background }}>
      <TabHeader>
        <FontText fontWeight="700" style={styles.title}>더보기</FontText>
      </TabHeader>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 20 + tabBarInset }]}
        showsVerticalScrollIndicator={false}
      >
        <SettingSection title="내 캠퍼스">
          <CampusSetting />
        </SettingSection>
        <SettingSection title="공지사항">
          <SettingRow
            icon={DepartmentIcon}
            label={myDepartment?.department ? `${myDepartment.department.name} 공지` : '학과 공지'}
            value={departmentValue}
            onPress={() => router.push(myDepartment?.department === null ? '/department/select' : '/department')}
          />
          <SettingRow
            icon={BookmarkIcon}
            label="북마크한 공지사항"
            onPress={() => router.push('/announcement/bookmark')}
          />
        </SettingSection>
        <SettingSection title="알림">
          <NotificationSetting />
        </SettingSection>
        <SettingSection title="캠퍼스 라운지">
          <SettingRow
            icon={BlockedIcon}
            label="차단한 작성자"
            value={blockedAuthors.length > 0 ? `${blockedAuthors.length}명` : undefined}
            onPress={() => router.push('/lounge-blocks')}
          />
        </SettingSection>
        <SettingSection title="화면 테마">
          <ThemeSetting />
        </SettingSection>
        <SettingSection title="소식 · 문의">
          <SettingRow
            icon={StarIcon}
            label="새로운 기능"
            onPress={() => router.push('/whats-new')}
          />
          <SettingRow
            icon={ChatIcon}
            label="문의/요청"
            value="카카오톡 오픈채팅"
            onPress={() => Linking.openURL(OPEN_CHAT_URL)}
          />
          <SettingRow
            icon={PrivacyIcon}
            label="개인정보처리방침"
            onPress={() => openWebPage(PRIVACY_POLICY_URL, '개인정보처리방침을 열지 못했어요.')}
          />
        </SettingSection>
        <View style={styles.footer}>
          <FontText style={[styles.footerText, { color: colors[theme].gray200 }]}>
            버전 {Application.nativeApplicationVersion} ({Application.nativeBuildVersion})
          </FontText>
          <Pressable onPress={() => router.push('/emoji-license')} hitSlop={8} accessibilityRole="link">
            <FontText style={[styles.footerText, { color: colors[theme].gray200 }]}>
              이모지: 토스페이스 © Viva Republica
            </FontText>
          </Pressable>
        </View>
      </ScrollView>
    </PageLayout>
  );
};

export default More;

const styles = StyleSheet.create({
  title: {
    fontSize: 22
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 6,
    gap: 20
  },
  footer: {
    alignItems: 'center',
    gap: 6
  },
  footerText: {
    fontSize: 12
  }
});

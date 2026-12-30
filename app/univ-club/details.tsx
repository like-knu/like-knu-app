import { useClubDetails } from '@/api/univClub';
import ClubLoadError from '@/app/univ-club/components/ClubLoadError';
import ClubTags from '@/app/univ-club/components/ClubTags';
import CaretRightIcon from '@/assets/icons/caret-right.svg';
import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { ClubDetails } from '@/types/univClubTypes';
import { findClubCategoryColor, withAlpha } from '@/utils/color';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const withScheme = (url: string) => /^https?:\/\//.test(url) ? url : `https://${url}`;

const getLinks = ({ instagram, youtubeUrl, homepageUrl }: ClubDetails) => {
  const account = instagram?.trim().replace(/^@/, '');
  return [
    {
      label: '인스타그램',
      url: account && (account.includes('/') ? withScheme(account) : `https://www.instagram.com/${account}`)
    },
    { label: '유튜브', url: youtubeUrl?.trim() && withScheme(youtubeUrl.trim()) },
    { label: '홈페이지', url: homepageUrl?.trim() && withScheme(homepageUrl.trim()) }
  ].filter((link): link is { label: string; url: string } => Boolean(link.url));
};

const formatDate = (dateTime: string) => {
  const [year, month, day] = dateTime.slice(0, 10).split('-').map(Number);
  return `${year}년 ${month}월 ${day}일`;
};

/** 인스타그램이나 유튜브 앱이 있으면 앱에서 열리도록 앱 안의 브라우저를 쓰지 않는다. */
const openLink = (url: string) => {
  Linking.openURL(url).catch(() => Alert.alert('오류', '페이지를 열지 못했어요.'));
};

const UnivClubDetailsPage = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { bottom } = useSafeAreaInsets();
  const { clubId } = useLocalSearchParams<{ clubId?: string }>();
  const { data: club, error, isValidating, mutate } = useClubDetails(clubId);

  const renderClub = (club: ClubDetails) => {
    const introduction = club.introduction?.trim();
    const links = getLinks(club);
    const categoryColor = findClubCategoryColor(club.category);

    return (
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 32 }]}>
        <View style={styles.profile}>
          {club.logoImageUrl ? (
            <Image
              source={{ uri: club.logoImageUrl }}
              contentFit="cover"
              style={[styles.logo, { backgroundColor: palette.gray300 }]}
            />
          ) : (
            <View style={[styles.logo, { backgroundColor: withAlpha(categoryColor, theme === 'dark' ? 0.22 : 0.12) }]}>
              <FontText fontWeight="700" style={[styles.initial, { color: categoryColor }]}>
                {Array.from(club.name)[0]}
              </FontText>
            </View>
          )}
          <View style={styles.profileTexts}>
            <FontText fontWeight="700" style={styles.name}>{club.name}</FontText>
            <ClubTags club={club} showCampus />
          </View>
        </View>

        <View style={styles.section}>
          <FontText fontWeight="700" style={styles.sectionTitle}>동아리 소개</FontText>
          <FontText style={introduction ? styles.introduction : [styles.introduction, { color: palette.gray100 }]}>
            {introduction || '등록된 소개가 없어요'}
          </FontText>
        </View>

        {links.length > 0 && (
          <View style={styles.section}>
            <FontText fontWeight="700" style={styles.sectionTitle}>SNS</FontText>
            <View style={[styles.links, { backgroundColor: palette.gray300 }]}>
              {links.map(({ label, url }) => (
                <Pressable
                  key={label}
                  onPress={() => openLink(url)}
                  accessibilityRole="link"
                  style={({ pressed }) => [styles.link, pressed && styles.pressed]}
                >
                  <FontText fontWeight="600" style={styles.linkText}>{label}</FontText>
                  <CaretRightIcon width={14} height={14} fill={palette.gray200} />
                </Pressable>
              ))}
            </View>
          </View>
        )}

        <FontText style={[styles.notice, { color: palette.gray100 }]}>
          {`${formatDate(club.updatedAt)}에 등록된 정보라 지금과 다를 수 있어요.`}
        </FontText>
      </ScrollView>
    );
  };

  const renderContent = () => {
    if (club) return renderClub(club);
    if (!clubId || (error && !isValidating)) return <ClubLoadError onRetry={() => mutate()} />;
    return <ActivityIndicator style={styles.loading} color={palette.gray200} />;
  };

  return (
    <PageLayout edges={['top']}>
      <BackHeader title="동아리" />
      {renderContent()}
    </PageLayout>
  );
};

export default UnivClubDetailsPage;

const styles = StyleSheet.create({
  loading: {
    paddingVertical: 80
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 28
  },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14
  },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center'
  },
  initial: {
    fontSize: 28
  },
  profileTexts: {
    flex: 1,
    gap: 8
  },
  name: {
    fontSize: 22
  },
  section: {
    gap: 10
  },
  sectionTitle: {
    fontSize: 17
  },
  introduction: {
    fontSize: 15,
    lineHeight: 24
  },
  links: {
    borderRadius: 14,
    overflow: 'hidden'
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14
  },
  pressed: {
    opacity: 0.6
  },
  linkText: {
    fontSize: 15
  },
  notice: {
    fontSize: 13,
    lineHeight: 19
  }
});

import { useWebsites } from '@/api/website';
import SearchIcon from '@/assets/icons/search.svg';
import StarIcon from '@/assets/icons/star.svg';
import XCircleIcon from '@/assets/icons/x-circle.svg';
import AskChatButton from '@/common/components/AskChatButton';
import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { campusName } from '@/constants/campus';
import colors, { campusColors } from '@/constants/colors';
import { fontName } from '@/constants/fonts';
import {
  KNU_WEBSITES,
  WEBSITE_CATEGORIES,
  WebsiteItem
} from '@/constants/websites';
import { getData, storeData } from '@/utils/storage';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Keyboard,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const FAVORITE_WEBSITES_KEY = 'favoriteWebsites';
const CACHED_WEBSITES_KEY = 'cachedWebsites';
const STAR_FILLED_COLOR = '#FAA131';

const withAlpha = (hexColor: string, alpha: number) => {
  const alphaHex = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  const clean = hexColor.startsWith('#') ? hexColor.slice(1) : hexColor;
  return `#${clean}${alphaHex}`;
};

const WebsitesPage = () => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const palette = colors[theme];
  const { bottom } = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [cachedWebsites, setCachedWebsites] = useState<WebsiteItem[] | null>(null);
  const [showAllColleges, setShowAllColleges] = useState(false);
  /** 챗봇의 사이트 카드로 들어오면 바로 보여줄 안내 */
  const { noticeId } = useLocalSearchParams<{ noticeId?: string }>();
  const [activeNoticeId, setActiveNoticeId] = useState<string | null>(noticeId ?? null);
  const { data: remoteWebsites } = useWebsites();

  const websites = useMemo(() => {
    if (remoteWebsites && remoteWebsites.length > 0) {
      return remoteWebsites;
    }
    if (cachedWebsites && cachedWebsites.length > 0) {
      return cachedWebsites;
    }
    return KNU_WEBSITES;
  }, [remoteWebsites, cachedWebsites]);

  useEffect(() => {
    getData(FAVORITE_WEBSITES_KEY).then((stored) => {
      if (!stored) return;
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setFavoriteIds(parsed.filter((item): item is string => typeof item === 'string'));
        }
      } catch {
        // 손상된 캐시 무시
      }
    });

    getData(CACHED_WEBSITES_KEY).then((stored) => {
      if (!stored) return;
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCachedWebsites(parsed);
        }
      } catch {
        // 손상된 캐시 무시
      }
    });
  }, []);

  useEffect(() => {
    if (remoteWebsites && remoteWebsites.length > 0) {
      storeData(CACHED_WEBSITES_KEY, JSON.stringify(remoteWebsites));
    }
  }, [remoteWebsites]);

  // 안내를 연 뒤에 서버의 최신 목록이 와도 바뀐 내용이 보이게 한다.
  const activeNotice = websites.find(({ id }) => id === activeNoticeId)?.notice ?? null;

  const toggleFavorite = (id: string) => {
    if (Platform.OS === 'ios') {
      Haptics.selectionAsync();
    }
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      storeData(FAVORITE_WEBSITES_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handlePressItem = async (item: WebsiteItem) => {
    Keyboard.dismiss();
    if (Platform.OS === 'ios') {
      Haptics.selectionAsync();
    }
    if (item.notice) {
      setActiveNoticeId(item.id);
      return;
    }
    if (!item.url) {
      return;
    }
    if (Platform.OS === 'web') {
      Linking.openURL(item.url);
      return;
    }
    try {
      await WebBrowser.openBrowserAsync(item.url);
    } catch {
      Linking.openURL(item.url);
    }
  };

  const trimmedQuery = query.trim().toLowerCase();

  const filteredBySearch = useMemo(() => {
    if (!trimmedQuery) return null;
    return websites.filter((item) => {
      const campusLabel = item.campus ? campusName[item.campus].name : '';
      return (
        item.title.toLowerCase().includes(trimmedQuery) ||
        item.description.toLowerCase().includes(trimmedQuery) ||
        campusLabel.toLowerCase().includes(trimmedQuery) ||
        item.keywords.some((kw) => kw.toLowerCase().includes(trimmedQuery))
      );
    });
  }, [trimmedQuery, websites]);

  const favoriteItems = useMemo(
    () => websites.filter((item) => favoriteIds.includes(item.id)),
    [favoriteIds, websites]
  );

  const renderWebsiteRow = (item: WebsiteItem, isLast: boolean) => {
    const isFavorite = favoriteIds.includes(item.id);
    const itemCampusColor = item.campus ? campusColors[item.campus] : null;

    return (
      <Pressable
        key={item.id}
        onPress={() => handlePressItem(item)}
        accessibilityRole={item.url ? 'link' : 'button'}
        accessibilityLabel={`${item.title}, ${item.description}`}
        style={({ pressed }) => [
          styles.itemRow,
          !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.gray300 },
          pressed && { backgroundColor: palette.press }
        ]}
      >
        <View style={styles.itemTextContainer}>
          <View style={styles.itemTitleRow}>
            <FontText fontWeight="600" style={styles.itemTitle}>
              {item.title}
            </FontText>
            {item.campus && itemCampusColor && (
              <View
                style={[
                  styles.campusBadge,
                  { backgroundColor: withAlpha(itemCampusColor, theme === 'dark' ? 0.22 : 0.12) }
                ]}
              >
                <FontText fontWeight="600" style={[styles.campusBadgeText, { color: itemCampusColor }]}>
                  {campusName[item.campus].name}
                </FontText>
              </View>
            )}
          </View>
          <FontText style={[styles.itemDescription, { color: palette.gray100 }]}>
            {item.description}
          </FontText>
        </View>
        <Pressable
          onPress={() => toggleFavorite(item.id)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={isFavorite ? `${item.title} 즐겨찾기 해제` : `${item.title} 즐겨찾기 추가`}
          style={styles.starButton}
        >
          <StarIcon
            width={22}
            height={22}
            fill={isFavorite ? STAR_FILLED_COLOR : palette.gray200}
          />
        </Pressable>
      </Pressable>
    );
  };

  return (
    <PageLayout edges={['top']} style={{ backgroundColor: palette.background }}>
      <BackHeader title="학교 사이트" />

      <View style={styles.searchWrapper}>
        <View style={[styles.searchBox, { backgroundColor: palette.container }]}>
          <SearchIcon width={18} height={18} fill={palette.gray200} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="사이트나 키워드 검색 (예: 기숙사, 성적)"
            placeholderTextColor={palette.gray200}
            style={[styles.searchInput, { color: palette.contrast }]}
            keyboardAppearance={theme}
            allowFontScaling={false}
            returnKeyType="search"
            onSubmitEditing={Keyboard.dismiss}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <XCircleIcon width={20} height={20} fill={palette.gray200} />
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottom + 24 }]}
      >
        {filteredBySearch ? (
          filteredBySearch.length > 0 ? (
            <View style={styles.section}>
              <FontText fontWeight="700" style={[styles.sectionTitle, { color: palette.gray100 }]}>
                검색 결과 ({filteredBySearch.length})
              </FontText>
              <View style={[styles.card, { backgroundColor: palette.container }]}>
                {filteredBySearch.map((item, index) =>
                  renderWebsiteRow(item, index === filteredBySearch.length - 1)
                )}
              </View>
              <AskChatButton
                question={query}
                from="website_search"
                hasResults
                backgroundColor={palette.container}
              />
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <FontText fontWeight="500" style={[styles.emptyText, { color: palette.gray100 }]}>
                {`'${query.trim()}'에 해당하는 사이트가 없어요`}
              </FontText>
              <AskChatButton question={query} from="website_search" backgroundColor={palette.container} />
            </View>
          )
        ) : (
          <>
            {favoriteItems.length > 0 && (
              <View style={styles.section}>
                <FontText fontWeight="700" style={[styles.sectionTitle, { color: palette.gray100 }]}>
                  즐겨찾기
                </FontText>
                <View style={[styles.card, { backgroundColor: palette.container }]}>
                  {favoriteItems.map((item, index) =>
                    renderWebsiteRow(item, index === favoriteItems.length - 1)
                  )}
                </View>
              </View>
            )}

            {WEBSITE_CATEGORIES.map((category) => {
              const items = websites.filter((item) => {
                if (item.category !== category.key) return false;
                if (category.key === 'college' && campus && !showAllColleges) {
                  return item.campus === campus;
                }
                return true;
              });

              if (items.length === 0) return null;

              return (
                <View key={category.key} style={styles.section}>
                  <View style={styles.sectionHeaderRow}>
                    <FontText fontWeight="700" style={[styles.sectionTitle, { color: palette.gray100 }]}>
                      {category.title}
                    </FontText>
                    {category.key === 'college' && campus && (
                      <Pressable
                        onPress={() => setShowAllColleges((prev) => !prev)}
                        hitSlop={8}
                      >
                        <FontText
                          fontWeight="600"
                          style={[styles.toggleText, { color: campusColors[campus] }]}
                        >
                          {showAllColleges ? `${campusName[campus].name}만 보기` : '전체 캠퍼스 보기'}
                        </FontText>
                      </Pressable>
                    )}
                  </View>
                  <View style={[styles.card, { backgroundColor: palette.container }]}>
                    {items.map((item, index) => renderWebsiteRow(item, index === items.length - 1))}
                  </View>
                </View>
              );
            })}
          </>
        )}
      </ScrollView>

      <Modal
        visible={activeNotice !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveNoticeId(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setActiveNoticeId(null)}>
          <Pressable
            style={[styles.modalCard, { backgroundColor: palette.container }]}
            onPress={() => {}}
          >
            {activeNotice && (
              <>
                <FontText fontWeight="700" style={styles.modalTitle}>
                  {activeNotice.title}
                </FontText>
                <FontText style={[styles.modalDescription, { color: palette.gray100 }]}>
                  {activeNotice.description}
                </FontText>

                <View style={[styles.modalInfoBox, { backgroundColor: palette.background }]}>
                  {activeNotice.items.map((info) => (
                    <View key={info.label} style={styles.modalInfoItem}>
                      <FontText fontWeight="700" style={styles.modalInfoLabel}>
                        {info.label}
                      </FontText>
                      <FontText selectable style={[styles.modalInfoDetail, { color: palette.gray100 }]}>
                        {info.detail}
                      </FontText>
                    </View>
                  ))}
                  {campus && activeNotice.campusKiosk?.[campus] && (
                    <View style={styles.modalInfoItem}>
                      <FontText fontWeight="700" style={styles.modalInfoLabel}>
                        {`${campusName[campus].name} 무인발급기 (무료)`}
                      </FontText>
                      <FontText selectable style={[styles.modalInfoDetail, { color: palette.gray100 }]}>
                        {activeNotice.campusKiosk[campus]}
                      </FontText>
                    </View>
                  )}
                </View>

                <Pressable
                  onPress={() => setActiveNoticeId(null)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.modalConfirmButton,
                    {
                      backgroundColor: campus ? campusColors[campus] : palette.blue,
                      opacity: pressed ? 0.88 : 1
                    }
                  ]}
                >
                  <FontText fontWeight="700" style={styles.modalConfirmText}>
                    확인
                  </FontText>
                </Pressable>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </PageLayout>
  );
};

export default WebsitesPage;

const styles = StyleSheet.create({
  searchWrapper: {
    paddingHorizontal: 20,
    paddingBottom: 10
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 44,
    gap: 10
  },
  searchInput: {
    flex: 1,
    fontFamily: fontName.medium,
    fontSize: 15,
    paddingVertical: 0
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 6,
    gap: 20
  },
  section: {
    gap: 8
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  sectionTitle: {
    fontSize: 14,
    paddingHorizontal: 4
  },
  toggleText: {
    fontSize: 13,
    paddingHorizontal: 4
  },
  card: {
    borderRadius: 16,
    overflow: 'hidden'
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12
  },
  itemTextContainer: {
    flex: 1,
    gap: 4
  },
  itemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6
  },
  itemTitle: {
    fontSize: 16
  },
  campusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6
  },
  campusBadgeText: {
    fontSize: 11
  },
  itemDescription: {
    fontSize: 13,
    lineHeight: 18
  },
  starButton: {
    padding: 4
  },
  // 입력하는 동안 작은 화면에서도 챗봇 버튼이 키보드에 가리지 않게 위쪽에 둔다.
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12
  },
  emptyText: {
    fontSize: 15
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24
  },
  modalCard: {
    width: '100%',
    borderRadius: 20,
    padding: 22,
    gap: 14
  },
  modalTitle: {
    fontSize: 19
  },
  modalDescription: {
    fontSize: 14,
    lineHeight: 20
  },
  modalInfoBox: {
    borderRadius: 14,
    padding: 14,
    gap: 12
  },
  modalInfoItem: {
    gap: 3
  },
  modalInfoLabel: {
    fontSize: 14
  },
  modalInfoDetail: {
    fontSize: 13,
    lineHeight: 18
  },
  modalConfirmButton: {
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2
  },
  modalConfirmText: {
    color: '#FFFFFF',
    fontSize: 15
  }
});

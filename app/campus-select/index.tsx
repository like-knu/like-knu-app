import CheckIcon from '@/assets/icons/check.svg';
import GrayIconDark from '@/assets/icons/gray-icon-dark.svg';
import GrayIconLight from '@/assets/icons/gray-icon-light.svg';
import PageLayout from '@/common/components/PageLayout';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { Campuses, campusName } from '@/constants/campus';
import colors, { campusColors } from '@/constants/colors';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

const CAMPUS_LIST = [Campuses.SINGWAN, Campuses.CHEONAN, Campuses.YESAN];

const withAlpha = (hexColor: string, alpha: number) => {
  const alphaHex = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  const clean = hexColor.startsWith('#') ? hexColor.slice(1) : hexColor;
  return `#${clean}${alphaHex}`;
};

const CampusSelectPage = () => {
  const { theme } = useTheme();
  const { changeCampus } = useCampus();
  const palette = colors[theme];
  const [selectedCampus, setSelectedCampus] = useState<Campuses | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleSelect = (campus: Campuses) => {
    if (Platform.OS === 'ios') {
      Haptics.selectionAsync();
    }
    setSelectedCampus(campus);
  };

  const handleConfirm = async () => {
    if (!selectedCampus || isSubmitting) {
      return;
    }
    setIsSubmitting(true);
    try {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      await changeCampus(selectedCampus);
    } finally {
      setIsSubmitting(false);
    }
  };

  const buttonColor = selectedCampus ? campusColors[selectedCampus] : palette.gray200;

  return (
    <PageLayout edges={['top', 'bottom']} style={{ backgroundColor: palette.background }}>
      <StatusBar style={theme === 'light' ? 'dark' : 'light'} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.header}>
          <View style={styles.brandRow}>
            {theme === 'light' ? (
              <GrayIconLight width={32} height={32} />
            ) : (
              <GrayIconDark width={32} height={32} />
            )}
            <FontText fontWeight="700" style={[styles.brandText, { color: palette.gray100 }]}>
              공주대처럼
            </FontText>
          </View>
          <FontText fontWeight="700" style={styles.title}>
            캠퍼스를 선택해 주세요
          </FontText>
          <FontText fontWeight="400" style={[styles.subtitle, { color: palette.gray100 }]}>
            선택한 캠퍼스에 맞는 공지, 셔틀버스, 식당 정보를 보여드려요
          </FontText>
        </View>

        <View style={styles.cardList}>
          {CAMPUS_LIST.map((campus) => {
            const info = campusName[campus];
            const accent = campusColors[campus];
            const isSelected = selectedCampus === campus;

            return (
              <Pressable
                key={campus}
                onPress={() => handleSelect(campus)}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected, checked: isSelected }}
                accessibilityLabel={info.fullName}
                style={({ pressed }) => [
                  styles.card,
                  {
                    backgroundColor: isSelected
                      ? withAlpha(accent, theme === 'dark' ? 0.16 : 0.08)
                      : pressed
                        ? palette.press
                        : palette.container,
                    borderColor: isSelected ? accent : 'transparent'
                  }
                ]}
              >
                <View style={styles.cardLeft}>
                  <View style={styles.cardTitleRow}>
                    <View style={[styles.colorDot, { backgroundColor: accent }]} />
                    <FontText
                      fontWeight="700"
                      style={[
                        styles.cardTitle,
                        { color: isSelected ? accent : palette.contrast }
                      ]}
                    >
                      {info.fullName}
                    </FontText>
                  </View>
                  <FontText style={[styles.cardDescription, { color: palette.gray100 }]}>
                    {info.description}
                  </FontText>
                </View>

                <View
                  style={[
                    styles.checkCircle,
                    isSelected
                      ? { backgroundColor: accent, borderColor: accent }
                      : { backgroundColor: 'transparent', borderColor: palette.gray200 }
                  ]}
                >
                  {isSelected && <CheckIcon width={16} height={16} fill="#FFFFFF" />}
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <FontText style={[styles.helperText, { color: palette.gray100 }]}>
          더보기 탭에서 언제든 캠퍼스를 바꿀 수 있어요
        </FontText>
        <Pressable
          onPress={handleConfirm}
          disabled={!selectedCampus || isSubmitting}
          accessibilityRole="button"
          accessibilityState={{ disabled: !selectedCampus || isSubmitting }}
          style={({ pressed }) => [
            styles.confirmButton,
            {
              backgroundColor: buttonColor,
              opacity: !selectedCampus ? 0.5 : pressed ? 0.88 : 1
            }
          ]}
        >
          <FontText fontWeight="700" style={styles.confirmButtonText}>
            시작하기
          </FontText>
        </Pressable>
      </View>
    </PageLayout>
  );
};

export default CampusSelectPage;

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 24
  },
  header: {
    marginBottom: 32
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18
  },
  brandText: {
    fontSize: 16,
    marginLeft: 2
  },
  title: {
    fontSize: 26,
    lineHeight: 36,
    marginBottom: 10
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20
  },
  cardList: {
    gap: 12
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 20,
    paddingHorizontal: 20,
    borderRadius: 18,
    borderWidth: 2,
    gap: 12
  },
  cardLeft: {
    flex: 1,
    gap: 6
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5
  },
  cardTitle: {
    fontSize: 18
  },
  cardDescription: {
    fontSize: 13,
    lineHeight: 18
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center'
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 12
  },
  helperText: {
    fontSize: 13,
    textAlign: 'center'
  },
  confirmButton: {
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center'
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 16
  }
});

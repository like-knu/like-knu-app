import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { EMOJI_COPYRIGHT, EMOJI_LICENSE } from '@/constants/emojiLicense';
import { ScrollView, StyleSheet } from 'react-native';

const EmojiLicensePage = () => {
  const { theme } = useTheme();

  return (
    <PageLayout edges={['top']}>
      <BackHeader title="라이선스" />
      <ScrollView contentContainerStyle={styles.content}>
        <FontText fontWeight="600" style={styles.copyright}>토스페이스{'\n'}{EMOJI_COPYRIGHT}</FontText>
        <FontText style={[styles.license, { color: colors[theme].gray100 }]}>{EMOJI_LICENSE}</FontText>
      </ScrollView>
    </PageLayout>
  );
};

export default EmojiLicensePage;

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 16
  },
  copyright: {
    fontSize: 14,
    lineHeight: 21
  },
  license: {
    fontSize: 13,
    lineHeight: 20
  }
});

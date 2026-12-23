import GridIcon from '@/assets/icons/grid.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { HOME_FEATURES, logFeatureOpen } from '@/constants/features';
import { Href, useRouter } from 'expo-router';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

const ICON_SIZE = 28;

const HomeShortcuts = () => {
  const { theme } = useTheme();
  const router = useRouter();

  const open = (href: Href) => {
    logFeatureOpen(href, 'home');
    router.navigate(href);
  };

  const renderItem = (name: string, href: Href, icon: ReactNode) => (
    <Pressable
      key={name}
      onPress={() => open(href)}
      accessibilityRole="button"
      style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors[theme].press }]}
    >
      {icon}
      <FontText fontWeight="600" style={styles.name} numberOfLines={1}>{name}</FontText>
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors[theme].container }]}>
      {HOME_FEATURES.map(({ name, href, Icon }) =>
        renderItem(name, href, <Icon width={ICON_SIZE} height={ICON_SIZE} />))}
      {renderItem('전체', '/features', <GridIcon width={ICON_SIZE} height={ICON_SIZE} fill={colors[theme].gray200} />)}
    </View>
  );
};

export default HomeShortcuts;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: 16,
    marginBottom: 10
  },
  item: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6
  },
  name: {
    fontSize: 12.5
  }
});

import BrowserWindowIcon from '@/assets/icons/browser-window.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

const HomeWebsites = () => {
  const { theme } = useTheme();
  const router = useRouter();

  return (
    <Pressable
      style={[styles.container, { backgroundColor: colors[theme].container }]}
      onPress={() => router.navigate('/websites')}
    >
      <View style={styles.box}>
        <BrowserWindowIcon width={28} height={28} />
        <FontText fontWeight="600" style={styles.title}>학교사이트</FontText>
      </View>
    </Pressable>
  );
};

export default HomeWebsites;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    height: 82,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    marginBottom: 10
  },
  box: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: 6
  },
  title: {
    fontSize: 14
  }
});

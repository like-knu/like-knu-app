import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import FontText from '@/common/text/FontText';
import React from 'react';
import { StyleSheet, View } from 'react-native';

const HomeCardTitle = ({ title }: { title: string }) => (
  <View style={styles.container}>
    <FontText fontWeight="700" style={styles.title} numberOfLines={1}>{title}</FontText>
    <ArrowRightIcon width={16} height={16} />
  </View>
);

export default HomeCardTitle;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  title: {
    flexShrink: 1,
    fontSize: 18
  }
});

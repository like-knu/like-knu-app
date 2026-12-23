import FontText from '@/common/text/FontText';
import { StyleSheet } from 'react-native';

const TabTitle = ({ title }: { title: string }) => (
  <FontText fontWeight="700" style={styles.title}>{title}</FontText>
);

export default TabTitle;

const styles = StyleSheet.create({
  title: {
    fontSize: 22
  }
});

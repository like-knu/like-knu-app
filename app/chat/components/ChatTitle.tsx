import BetaBadge from '@/common/components/BetaBadge';
import FontText from '@/common/text/FontText';
import { StyleSheet, View } from 'react-native';

const ChatTitle = () => (
  <View style={styles.container}>
    <FontText fontWeight="600" style={styles.title}>챗봇</FontText>
    <BetaBadge />
  </View>
);

export default ChatTitle;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  title: {
    fontSize: 20
  }
});

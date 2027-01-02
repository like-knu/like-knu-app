import CloseButton from '@/common/components/CloseButton';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { dismissMealWidgetHint, isMealWidgetHintDismissed } from '@/utils/mealWidgetHintStorage';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

/** 위젯을 눌러 들어왔지만 고정한 식당이 없는 사용자에게 핀의 쓰임을 알려준다. */
const MealWidgetHint = () => {
  const { theme } = useTheme();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    isMealWidgetHintDismissed().then((isDismissed) => setIsVisible(!isDismissed));
  }, []);

  const close = () => {
    setIsVisible(false);
    dismissMealWidgetHint();
  };

  if (!isVisible) return null;

  return (
    <View style={[styles.container, { backgroundColor: colors[theme].background }]}>
      <FontText style={[styles.text, { color: colors[theme].contrast }]}>핀을 누르면 위젯에 이 식당만 나와요</FontText>
      <CloseButton onPress={close} />
    </View>
  );
};

export default MealWidgetHint;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 20,
    marginBottom: 10,
    paddingLeft: 16,
    paddingRight: 12,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 12
  },
  text: {
    flex: 1,
    fontSize: 14
  }
});

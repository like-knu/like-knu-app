import { useTheme } from '@/common/contexts/ThemeContext';
import colors from '@/constants/colors';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

const SHOW_DELAY_MS = 400;

/** 저장이 오래 걸릴 때만 보여준다. 금방 끝나면 깜빡이지 않도록 표시하지 않는다. */
const SavingIndicator = ({ isSaving }: { isSaving: boolean }) => {
  const { theme } = useTheme();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!isSaving) {
      setIsVisible(false);
      return;
    }
    const timer = setTimeout(() => setIsVisible(true), SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isSaving]);

  if (!isVisible) return null;
  return <ActivityIndicator size="small" color={colors[theme].gray200} accessibilityLabel="저장 중" />;
};

export default SavingIndicator;

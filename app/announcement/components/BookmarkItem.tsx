import BookmarkIcon from '@/assets/icons/bookmark-fill.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import colors from '@/constants/colors';
import { useBookmark } from '@/utils/bookmark';
import { showToast } from '@/utils/toast';
import { Pressable } from 'react-native';

export interface BookmarkItemProps {
  announcementId: string;
  isBookmarked: boolean;
}

const BookmarkItem = ({ announcementId, isBookmarked: initialValue }: BookmarkItemProps) => {
  const { theme } = useTheme();
  const { isBookmarked, isSaving, change } = useBookmark(announcementId, initialValue);

  const handlePress = async () => {
    const next = !isBookmarked;
    if (!(await change(next))) {
      showToast(next ? '북마크에 추가하지 못했어요.' : '북마크에서 삭제하지 못했어요.', theme);
    }
  };

  return (
    <Pressable
      style={{ padding: 4 }}
      onPress={handlePress}
      disabled={isSaving}
      accessibilityRole="button"
      accessibilityLabel="북마크"
      accessibilityState={{ selected: isBookmarked, disabled: isSaving }}
    >
      <BookmarkIcon width={24} height={24} fill={isBookmarked ? colors[theme].blue : colors[theme].gray300} />
    </Pressable>
  );
};

export default BookmarkItem;

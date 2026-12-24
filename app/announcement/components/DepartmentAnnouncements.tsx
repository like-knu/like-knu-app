import { useMyDepartment } from '@/api/department';
import AnnouncementList from '@/app/announcement/components/AnnouncementList';
import DepartmentIntro from '@/app/department/components/DepartmentIntro';
import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { categories } from '@/constants/announcement';
import colors from '@/constants/colors';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

const DepartmentAnnouncements = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const router = useRouter();
  const { data: myDepartment, error, mutate } = useMyDepartment();

  if (myDepartment === undefined) {
    return (
      <View style={styles.centered}>
        {error ? (
          <>
            <FontText style={{ color: palette.gray100 }}>학과 정보를 불러오지 못했어요</FontText>
            <Pressable onPress={() => mutate()} hitSlop={8} accessibilityRole="button">
              <FontText fontWeight="600" style={{ color: palette.blue }}>다시 시도</FontText>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator color={palette.gray200} />
        )}
      </View>
    );
  }

  const { department, notification } = myDepartment;
  if (!department) return <DepartmentIntro department={null} />;

  const status = department.collecting ? `알림 ${notification ? '켜짐' : '꺼짐'}` : '변경';
  return (
    <>
      <Pressable
        onPress={() => router.push('/department')}
        accessibilityRole="button"
        accessibilityLabel={`${department.name}, ${status}, 우리 학과 설정`}
        style={({ pressed }) => [
          styles.header,
          { borderBottomColor: palette.gray300 },
          pressed && { backgroundColor: palette.press }
        ]}
      >
        <FontText fontWeight="600" style={styles.name} numberOfLines={1}>{department.name}</FontText>
        <FontText style={[styles.status, { color: notification ? palette.blue : palette.gray100 }]}>{status}</FontText>
        <ArrowRightIcon width={14} height={14} fill={palette.gray200} />
      </Pressable>
      {department.collecting
        // 학과를 바꾸면 이전 학과의 공지가 남지 않도록 목록을 새로 만든다.
        ? <AnnouncementList key={department.id} category={categories.DEPARTMENT.value} departmentId={department.id} />
        : <DepartmentIntro department={department} />}
    </>
  );
};

export default DepartmentAnnouncements;

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: 24,
    borderBottomWidth: 0.5,
    gap: 4
  },
  name: {
    flex: 1,
    fontSize: 15
  },
  status: {
    fontSize: 13
  }
});

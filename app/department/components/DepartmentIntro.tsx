import { Department } from '@/api/department';
import GraduationCapEmoji from '@/assets/emojis/graduation-cap.svg';
import AnimatedButton from '@/common/components/AnimatedButton';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { openDepartmentHomepage } from '@/utils/department';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

interface DepartmentIntroProps {
  /** 공지를 볼 수 없는 학과. 아직 고르지 않았으면 null */
  department: Department | null;
}

/** 학과 공지 목록을 보여줄 수 없을 때 대신 보여준다. */
const DepartmentIntro = ({ department }: DepartmentIntroProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const router = useRouter();

  return (
    <View style={styles.container}>
      <GraduationCapEmoji width={48} height={48} />
      <FontText fontWeight="600" style={styles.title}>
        {department ? '아직 앱에서 공지를 볼 수 없는 학과예요' : '우리 학과 공지를 앱에서 확인해 보세요'}
      </FontText>
      <FontText style={[styles.description, { color: palette.gray100 }]}>
        {department ? '학과 홈페이지에서 확인해 주세요.' : '학과를 고르면 새 공지 알림도 받을 수 있어요.'}
      </FontText>
      <AnimatedButton
        onPress={() => department ? openDepartmentHomepage(department) : router.push('/department/select')}
        style={[styles.button, { backgroundColor: palette.blue }]}
      >
        <FontText fontWeight="600" style={styles.buttonText}>
          {department ? '학과 홈페이지 열기' : '학과 선택하기'}
        </FontText>
      </AnimatedButton>
    </View>
  );
};

export default DepartmentIntro;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 60,
    gap: 8
  },
  title: {
    fontSize: 17,
    marginTop: 8,
    textAlign: 'center'
  },
  description: {
    fontSize: 14,
    textAlign: 'center'
  },
  button: {
    marginTop: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12
  },
  buttonText: {
    fontSize: 15,
    color: 'white'
  }
});

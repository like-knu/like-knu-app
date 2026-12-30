import { Department, useDepartments, useMyDepartment } from '@/api/department';
import DepartmentReportModal from '@/app/department/components/DepartmentReportModal';
import CaretDownIcon from '@/assets/icons/caret-down.svg';
import CheckIcon from '@/assets/icons/check.svg';
import SearchIcon from '@/assets/icons/search.svg';
import XCircleIcon from '@/assets/icons/x-circle.svg';
import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import SavingIndicator from '@/common/components/SavingIndicator';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { Campuses } from '@/constants/campus';
import colors from '@/constants/colors';
import { fontName } from '@/constants/fonts';
import { searchDepartments, useSaveMyDepartment } from '@/utils/department';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** 단과대학이 하나뿐인 캠퍼스에서는 그 대학을 맨 위에 펼쳐 둔다. */
const CAMPUS_COLLEGES: Partial<Record<Campuses, string>> = {
  [Campuses.CHEONAN]: '천안공과대학',
  [Campuses.YESAN]: '산업과학대학'
};

const DepartmentSelectPage = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { campus } = useCampus();
  const { data: departments, error, mutate } = useDepartments();
  const { data: myDepartment } = useMyDepartment();
  const { save, pending } = useSaveMyDepartment();
  const [query, setQuery] = useState('');
  const [isReporting, setIsReporting] = useState(false);
  const campusCollege = campus ? CAMPUS_COLLEGES[campus as Campuses] : undefined;
  const [openColleges, setOpenColleges] = useState<string[]>(() =>
    [campusCollege, myDepartment?.department?.college].filter((college) => college !== undefined)
  );

  const selectedId = (pending ?? myDepartment)?.department?.id;
  const colleges = useMemo(() => {
    const names = [...new Set(departments?.map(({ college }) => college))];
    return names.sort((a, b) => Number(b === campusCollege) - Number(a === campusCollege));
  }, [departments, campusCollege]);
  const isSearching = query.trim().length > 0;
  const searched = useMemo(() => searchDepartments(departments ?? [], query), [departments, query]);

  const toggleCollege = (college: string) => {
    setOpenColleges((current) =>
      current.includes(college) ? current.filter((name) => name !== college) : [...current, college]
    );
  };

  const select = async (department: Department) => {
    Keyboard.dismiss();
    if (department.id === selectedId) {
      router.back();
      return;
    }
    if (await save({ department, notification: department.collecting && (myDepartment?.notification ?? false) })) {
      router.back();
    }
  };

  const renderDepartment = (department: Department, description?: string) => {
    const isSelected = department.id === selectedId;
    return (
      <Pressable
        key={department.id}
        onPress={() => select(department)}
        // 지금 고른 학과를 모르는 채로 저장하면 알림 설정이 꺼질 수 있다.
        disabled={pending !== null || myDepartment === undefined}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected }}
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: palette.press }]}
      >
        <View style={styles.rowText}>
          <FontText
            fontWeight={isSelected ? '600' : '500'}
            style={[styles.name, { color: isSelected ? palette.blue : palette.contrast }]}
          >
            {department.name}
          </FontText>
          {description && (
            <FontText style={[styles.description, { color: palette.gray100 }]}>{description}</FontText>
          )}
        </View>
        {isSelected && <CheckIcon width={24} height={24} fill={palette.blue} />}
      </Pressable>
    );
  };

  const openReport = () => {
    Keyboard.dismiss();
    setIsReporting(true);
  };

  const reportButton = campus && (
    <Pressable
      onPress={openReport}
      accessibilityRole="button"
      style={[styles.reportButton, { backgroundColor: palette.background }]}
    >
      <FontText fontWeight="600" style={styles.reportText}>목록에 없는 학과 알려주기</FontText>
    </Pressable>
  );

  const renderContent = () => {
    if (!departments) {
      return (
        <View style={styles.centered}>
          {error ? (
            <>
              <FontText style={{ color: palette.gray100 }}>학과 목록을 불러오지 못했어요</FontText>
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
    if (isSearching && searched.length === 0) {
      return (
        <View style={styles.empty}>
          <FontText style={{ color: palette.gray100 }}>검색 결과가 없어요</FontText>
          {reportButton}
        </View>
      );
    }
    return (
      <ScrollView
        style={styles.list}
        contentContainerStyle={{ paddingBottom: bottom + 20 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {isSearching
          ? searched.map((department) => renderDepartment(department, department.college))
          : colleges.map((college) => {
            const isOpen = openColleges.includes(college);
            return (
              <View key={college} style={[styles.college, { borderBottomColor: palette.gray300 }]}>
                <Pressable
                  onPress={() => toggleCollege(college)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isOpen }}
                  style={({ pressed }) => [styles.collegeHeader, pressed && { backgroundColor: palette.press }]}
                >
                  <FontText fontWeight="600" style={styles.collegeName}>{college}</FontText>
                  <View style={isOpen && styles.opened}>
                    <CaretDownIcon width={12} height={12} fill={palette.gray200} />
                  </View>
                </Pressable>
                {isOpen && departments
                  .filter((department) => department.college === college)
                  .map((department) => renderDepartment(department))}
              </View>
            );
          })}
        <View style={styles.footer}>
          <FontText style={{ color: palette.gray100 }}>찾는 학과가 없나요?</FontText>
          {reportButton}
        </View>
      </ScrollView>
    );
  };

  return (
    <PageLayout edges={['top']}>
      <BackHeader title="학과 선택" button={<SavingIndicator isSaving={pending !== null} />} />
      <View style={styles.searchWrapper}>
        <View style={[styles.searchBox, { backgroundColor: palette.background }]}>
          <SearchIcon width={18} height={18} fill={palette.gray200} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="학과 검색 (예: 컴공)"
            placeholderTextColor={palette.gray200}
            style={[styles.searchInput, { color: palette.contrast }]}
            keyboardAppearance={theme}
            allowFontScaling={false}
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={Keyboard.dismiss}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityRole="button" accessibilityLabel="검색어 지우기">
              <XCircleIcon width={20} height={20} fill={palette.gray200} />
            </Pressable>
          )}
        </View>
      </View>
      {renderContent()}
      {isReporting && campus && (
        <DepartmentReportModal
          campus={campus}
          query={searched.length === 0 ? query.trim() : ''}
          onClose={() => setIsReporting(false)}
        />
      )}
    </PageLayout>
  );
};

export default DepartmentSelectPage;

const styles = StyleSheet.create({
  searchWrapper: {
    paddingHorizontal: 20,
    paddingBottom: 10
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 44,
    gap: 10
  },
  searchInput: {
    flex: 1,
    fontFamily: fontName.medium,
    fontSize: 15,
    paddingVertical: 0
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12
  },
  // 버튼이 키보드에 가려지지 않게 위쪽에 둔다.
  empty: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 16
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 12
  },
  reportButton: {
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 12
  },
  reportText: {
    fontSize: 14
  },
  list: {
    flex: 1
  },
  college: {
    borderBottomWidth: 1
  },
  collegeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 54,
    paddingHorizontal: 20
  },
  collegeName: {
    fontSize: 16
  },
  opened: {
    transform: [{ rotate: '180deg' }]
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingVertical: 8,
    paddingLeft: 28,
    paddingRight: 16,
    gap: 12
  },
  rowText: {
    flex: 1,
    gap: 3
  },
  name: {
    fontSize: 15
  },
  description: {
    fontSize: 13
  }
});

import { Department, MyDepartment, updateMyDepartment, useMyDepartment } from '@/api/department';
import { useDeviceId } from '@/utils/device';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Alert, Linking } from 'react-native';

/** 우리 학과와 알림 설정을 저장한다. 저장하지 못하면 안내하고 false를 돌려준다. */
export const useSaveMyDepartment = () => {
  const { deviceId } = useDeviceId();
  const { mutate } = useMyDepartment();
  // 저장하는 동안 보여줄 설정. 서버가 느려도 누른 값이 바로 보이게 한다.
  const [pending, setPending] = useState<MyDepartment | null>(null);

  const save = async (next: MyDepartment, prepare?: () => Promise<boolean>): Promise<boolean> => {
    if (!deviceId || pending) return false;
    setPending(next);
    const departmentId = next.department?.id ?? null;
    try {
      if (prepare && !(await prepare())) return false;
      const updated = await updateMyDepartment(deviceId, departmentId, next.notification);
      await mutate(updated, { revalidate: false });
      return true;
    } catch {
      // 응답만 늦고 저장은 됐을 수 있어 실제 값을 확인한다.
      const actual = await mutate().catch(() => undefined);
      const isSaved = actual !== undefined
        && (actual.department?.id ?? null) === departmentId
        && actual.notification === next.notification;
      if (!isSaved) {
        Alert.alert('오류', '설정을 변경하지 못했어요. 잠시 후 다시 시도해 주세요.');
      }
      return isSaved;
    } finally {
      setPending(null);
    }
  };

  return { save, pending };
};

export const openDepartmentHomepage = async ({ homepageUrl }: Pick<Department, 'homepageUrl'>) => {
  try {
    await WebBrowser.openBrowserAsync(homepageUrl);
  } catch {
    Linking.openURL(homepageUrl).catch(() => Alert.alert('오류', '학과 홈페이지를 열지 못했어요.'));
  }
};

const normalize = (text: string) => text.toLowerCase().replace(/[^0-9a-z가-힣ㄱ-ㅎㅏ-ㅣ]/g, '');

/** '컴공'처럼 줄여 쓴 이름도 찾는다. 검색어가 그대로 들어 있는 학과를 먼저 보여준다. */
export const searchDepartments = (departments: Department[], query: string): Department[] => {
  const keyword = normalize(query);
  if (!keyword) return [];
  const exact = departments.filter(({ name }) => normalize(name).includes(keyword));
  const abbreviated = departments.filter((department) => {
    if (keyword.length < 2 || exact.includes(department)) return false;
    let matched = 0;
    for (const letter of normalize(department.name)) {
      if (letter === keyword[matched]) matched++;
    }
    return matched === keyword.length;
  });
  return [...exact, ...abbreviated];
};

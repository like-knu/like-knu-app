import { useDeviceId } from '@/utils/device';
import http, { extractBodyFromResponse } from '@/utils/http';
import useSWR from 'swr';

export interface Department {
  id: number;
  name: string;
  college: string;
  homepageUrl: string;
  /** 앱에서 공지를 볼 수 있는지 여부. false면 학과 홈페이지로 안내한다. */
  collecting: boolean;
}

export interface MyDepartment {
  /** 고르지 않았으면 null */
  department: Department | null;
  notification: boolean;
}

export const useDepartments = () => {
  const fetcher = async (uri: string) => {
    const response = await http.get<Department[]>(uri);
    return extractBodyFromResponse<Department[]>(response) ?? [];
  };

  return useSWR('/api/departments', fetcher);
};

export const useMyDepartment = () => {
  const { deviceId } = useDeviceId();

  const fetcher = async (uri: string, deviceId: string) => {
    const response = await http.getWithParams<MyDepartment>(uri, { deviceId });
    return extractBodyFromResponse<MyDepartment>(response);
  };

  return useSWR(deviceId ? ['/api/departments/me', deviceId] : null, ([uri, deviceId]) => fetcher(uri, deviceId));
};

/** departmentId가 null이면 선택을 해제한다. */
export const updateMyDepartment = async (deviceId: string, departmentId: number | null, notification: boolean) => {
  const response = await http.put<MyDepartment, any>('/api/departments/me', { deviceId, departmentId, notification });
  return extractBodyFromResponse<MyDepartment>(response);
};

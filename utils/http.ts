import { APIResponse } from '@/types/response';
import { getData } from '@/utils/storage';
import axios, { AxiosResponse } from 'axios';

export const API_URL = process.env.EXPO_PUBLIC_SERVER_URL;

// 서버가 응답하지 않을 때 로딩이나 잠긴 버튼이 끝없이 이어지지 않게 한다.
// 화면을 열 때 조회가 몰리면 뒤의 요청은 차례를 기다리므로 조회는 더 넉넉하게 둔다.
const READ_TIMEOUT_MS = 15_000;
const WRITE_TIMEOUT_MS = 10_000;

const instance = axios.create({
  baseURL: API_URL,
});

instance.interceptors.response.use(
  (res) => res,
  (error) => {
    console.error('=== AXIOS ERROR DEBUG ===');
    console.error('Error message:', error.message);
    console.error('Error code:', error.code);
    console.error('Error request:', error.request);
    console.error('Error response:', error.response);
    console.error('Error config:', error.config);
    console.error('Network error check:', error.message === 'Network Error');
    console.error('========================');

    console.error(
      `${error.config?.method?.toUpperCase()}:${error.config?.url} Error : TIME(${new Date()})\n\n${error}`,
    );
    return Promise.reject(error);
  },
);

instance.interceptors.request.use(
  async (config) => {
    config.headers['Device-Id'] = await getData('deviceId');
    config.timeout = config.method === 'get' ? READ_TIMEOUT_MS : WRITE_TIMEOUT_MS;
    return config;
  },
  (error) => {
    console.error(
      `${error.config.method.toUpperCase()}:${error.config.url} Error : TIME(${new Date()})`,
    );
  },
);

export const extractBodyFromResponse = <T>(response: AxiosResponse<APIResponse<T>>) => {
  return response.data.data.body;
};

export const extractMessageFromResponse = (response: AxiosResponse<APIResponse<any>>) => {
  return response.data.message;
};

const http = {
  get: <T>(uri: string) => {
    return instance.get<APIResponse<T>>(uri);
  },
  getWithParams: <T>(uri: string, params: any) => {
    return instance.get<APIResponse<T>>(uri, { params: params })
  },
  post: <T, D>(uri: string, data?: D) => {
    return instance.post<APIResponse<T>, D>(uri, data);
  },
  postWithParams: <T, D>(uri: string, data?: D, params?: any) => {
    return instance.post<APIResponse<T>, D>(uri, data, { params: params });
  },
  put: <T, D>(uri: string, data?: D) => {
    return instance.put<APIResponse<T>>(uri, data);
  },
  putWithParams: <T, D>(uri: string, data?: D, params?: any) => {
    return instance.put<APIResponse<T>>(uri, data, { params: params });
  },
  delete: <T>(uri: string) => {
    return instance.delete<APIResponse<T>>(uri);
  },
  deleteWithParams: <T>(uri: string, params?: any) => {
    return instance.delete<APIResponse<T>>(uri, { params: params });
  }
};

export default http;

import { API_URL } from '@/utils/http';

/**
 * - ok: 정상
 * - maintenance: 서버가 오류로 응답함
 * - timeout: 서버가 제한 시간 안에 응답하지 않음
 * - unreachable: 서버에 연결하지 못함. 대부분 기기의 인터넷 연결 문제다.
 */
export type ServerStatus = 'ok' | 'maintenance' | 'timeout' | 'unreachable';

const REQUEST_TIMEOUT_MS = 8_000;
const RECHECK_DELAY_MS = 1_500;

export const checkServerStatus = async (): Promise<ServerStatus> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}/actuator/health`, { signal: controller.signal });
    if (response.status >= 500) return 'maintenance';
    // 로그인이 필요한 와이파이는 다른 페이지로 응답하므로 내용까지 확인한다.
    const body = await response.json();
    return body?.status === 'UP' ? 'ok' : 'unreachable';
  } catch {
    return controller.signal.aborted ? 'timeout' : 'unreachable';
  } finally {
    clearTimeout(timer);
  }
};

/** 연결이 바뀌거나 서버가 재시작하는 순간의 실패로 판단하지 않도록, 정상이 아니면 한 번 더 확인한다. */
export const checkServerStatusWithRetry = async (): Promise<ServerStatus> => {
  const status = await checkServerStatus();
  if (status === 'ok') return status;
  await new Promise((resolve) => setTimeout(resolve, RECHECK_DELAY_MS));
  return checkServerStatus();
};

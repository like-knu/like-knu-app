/**
 * 서버가 보낸 안내 문구를 꺼낸다.
 * 안내 문구는 400 응답의 본문에 문자열로 오고, 그 외 오류에는 fallback을 보여준다.
 */
export const extractErrorMessage = (error: any, fallback: string): string => {
  const data = error?.response?.data;
  return error?.response?.status === 400 && typeof data === 'string' && data.trim() ? data.trim() : fallback;
};

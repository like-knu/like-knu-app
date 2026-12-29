import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

/**
 * 화면을 보는 동안 주기적으로 다시 불러오고, 다른 화면에서 돌아오면 바로 불러온다.
 * SWR의 refreshInterval은 돌아온 뒤 한 주기를 기다리고 요청이 실패하면 멈추므로, 늘 최신이어야 하는 정보에는 이 훅을 쓴다.
 */
export const useFocusPolling = (isFocused: boolean, refresh: () => Promise<unknown>, interval: number) => {
  // 처음 열릴 때는 SWR이 이미 불러오므로 다시 요청하지 않는다.
  const wasFocusedRef = useRef(isFocused);

  useEffect(() => {
    if (!isFocused) {
      wasFocusedRef.current = false;
      return;
    }
    if (!wasFocusedRef.current) {
      wasFocusedRef.current = true;
      refresh();
    }
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') {
        refresh();
      }
    }, interval);
    return () => clearInterval(timer);
  }, [isFocused, refresh, interval]);
};

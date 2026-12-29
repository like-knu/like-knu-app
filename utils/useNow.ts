import { useEffect, useState } from 'react';

const CLOCK_INTERVAL = 10_000;

/** 화면을 보는 동안 남은 시간을 다시 계산할 수 있게 현재 시각을 갱신한다. */
export const useNow = (isFocused: boolean) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (!isFocused) return;
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), CLOCK_INTERVAL);
    return () => clearInterval(timer);
  }, [isFocused]);

  return now;
};

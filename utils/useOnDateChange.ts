import { useEffect, useRef } from 'react';

/** 화면을 켜 둔 채 날짜가 바뀌면 callback을 실행한다. 처음 열릴 때는 SWR이 불러오므로 실행하지 않는다. */
export const useOnDateChange = (dateKey: string, callback: () => Promise<unknown>) => {
  const previousKeyRef = useRef(dateKey);

  useEffect(() => {
    if (previousKeyRef.current === dateKey) return;
    previousKeyRef.current = dateKey;
    callback().catch(() => {});
  }, [dateKey, callback]);
};

import { useEffect, useState } from 'react';

/** 새로 온 것으로 보는 시간. 등장 애니메이션이 끝날 만큼이면 된다. */
const ARRIVED_MS = 1_000;

const EMPTY: ReadonlySet<number> = new Set();

/**
 * 화면을 연 뒤 새로 들어온 항목의 ID. 잠시 뒤 비워진다.
 * 처음 불러온 항목과, scope(보고 있는 목록)를 바꿔 불러온 항목은 새로 온 것으로 보지 않는다.
 * isReady: ids가 지금 scope의 것이면 true. 이전 목록을 보여주는 동안에는 false
 */
export const useArrivedIds = (ids: number[], scope: string, isReady: boolean): ReadonlySet<number> => {
  const [state, setState] = useState<{ scope: string; seen: ReadonlySet<number> | null; arrived: ReadonlySet<number> }>({
    scope,
    seen: null,
    arrived: EMPTY
  });

  // 새 항목이 그려지기 전에 알아야 등장 애니메이션을 넣을 수 있어 렌더링 중에 비교한다.
  let current = state;
  if (current.scope !== scope) {
    current = { scope, seen: null, arrived: EMPTY };
  }
  if (isReady) {
    const { seen } = current;
    if (seen === null) {
      current = { scope, seen: new Set(ids), arrived: EMPTY };
    } else {
      const added = ids.filter((id) => !seen.has(id));
      if (added.length > 0) {
        current = { scope, seen: new Set([...seen, ...added]), arrived: new Set(added) };
      }
    }
  }
  if (current !== state) setState(current);

  const { arrived } = current;
  useEffect(() => {
    if (arrived.size === 0) return;
    const timer = setTimeout(
      () => setState((prev) => (prev.arrived === arrived ? { ...prev, arrived: EMPTY } : prev)),
      ARRIVED_MS
    );
    return () => clearTimeout(timer);
  }, [arrived]);

  return arrived;
};

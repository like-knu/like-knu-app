import { startTrayRound, submitTrayRecord, useTrayLeaderboard } from '@/api/trayStacking';
import { useCampus } from '@/common/contexts/CampusContext';
import { TrayRecord } from '@/constants/trayStacking';
import { useDeviceId } from '@/utils/device';
import { isAxiosError } from 'axios';
import { useRef, useState } from 'react';

/** 서버가 가능한 기록인지 확인할 때 쓰는 층마다의 최소 시간. 서버 값(150ms)보다 조금 넉넉하게 둔다. */
const MIN_MS_PER_FLOOR = 170;

export type RankingStatus = 'idle' | 'saving' | 'saved' | 'failed';

interface StartedRound {
  roundId: string;
  startedAt: number;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** 판의 시작과 끝을 서버에 알려 순위에 반영한다. 실패해도 게임은 그대로 할 수 있다. */
export const useTrayRanking = () => {
  const { deviceId } = useDeviceId();
  const { campus } = useCampus();
  const { data: leaderboard, mutate } = useTrayLeaderboard();
  const [status, setStatus] = useState<RankingStatus>('idle');
  const roundRef = useRef<Promise<StartedRound | null>>(Promise.resolve(null));
  const submissionRef = useRef<Promise<void>>(Promise.resolve());
  const roundNumberRef = useRef(0);

  const startRound = () => {
    roundNumberRef.current += 1;
    setStatus('idle');
    if (!deviceId) return;
    // 서버는 가장 최근에 시작한 판의 기록만 받으므로, 앞 판의 기록을 다 보낸 뒤에 시작을 알린다.
    roundRef.current = submissionRef.current
      .then(() => startTrayRound(deviceId))
      .then((roundId) => ({ roundId, startedAt: Date.now() }))
      .catch(() => null);
  };

  const finishRound = (record: TrayRecord) => {
    if (record.floors === 0) return;
    const roundNumber = roundNumberRef.current;
    const round = roundRef.current;
    // 기록을 보내는 사이에 새 판을 시작했으면 새 판의 화면을 바꾸지 않는다.
    const showStatus = (nextStatus: RankingStatus) => {
      if (roundNumberRef.current === roundNumber) setStatus(nextStatus);
    };

    const submit = async () => {
      const started = await round;
      if (!started || !deviceId || !campus) throw new Error('시작을 알리지 못한 판');
      // 연결이 느려 시작을 늦게 알렸다면 실제보다 짧게 한 것으로 보이므로 그만큼 기다린다.
      await wait(started.startedAt + record.floors * MIN_MS_PER_FLOOR - Date.now());
      const send = () => submitTrayRecord(deviceId, started.roundId, campus, record);
      const updated = await send().catch((error) => {
        if (isAxiosError(error) && !error.response) return send();
        throw error;
      });
      await mutate(updated, { revalidate: false });
    };

    setStatus('saving');
    submissionRef.current = submit().then(() => showStatus('saved'), () => showStatus('failed'));
  };

  return { status, me: leaderboard?.me ?? null, startRound, finishRound };
};

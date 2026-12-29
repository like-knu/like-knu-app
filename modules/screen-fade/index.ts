import { NativeModule, requireOptionalNativeModule } from 'expo';

declare class ScreenFadeModule extends NativeModule {
  coverAsync(): Promise<void>;
  revealAsync(duration: number): Promise<void>;
}

// 이 모듈이 없는 이전 스토어 버전에도 OTA 업데이트가 나갈 수 있으므로 없어도 동작해야 한다.
const nativeModule = requireOptionalNativeModule<ScreenFadeModule>('ScreenFade');

/** 현재 화면을 캡처해 맨 위에 덮는다. 터치는 막지 않는다. */
export const coverScreen = async () => {
  await nativeModule?.coverAsync();
};

/** 덮어 둔 캡처를 서서히 투명하게 만들어 걷어낸다. */
export const revealScreen = async (duration = 300) => {
  await nativeModule?.revealAsync(duration);
};

export const isScreenFadeAvailable = nativeModule !== null;

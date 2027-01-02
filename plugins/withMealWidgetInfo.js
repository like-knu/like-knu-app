const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const REFRESH_INTERVAL_MILLIS = 30 * 60 * 1000;
const PREVIEW_NAME = 'meal_widget_preview';
const PREVIEW_IMAGES = {
  'drawable-xxhdpi': 'assets/widgets/meal-widget-preview.png',
  'drawable-night-xxhdpi': 'assets/widgets/meal-widget-preview-dark.png'
};

/**
 * expo-widgets가 지원하지 않는 Android 위젯 설정을 더한다.
 * - 끼니와 다크 모드가 바뀌면 위젯에도 반영되도록 시스템이 허용하는 가장 짧은 간격인 30분마다 다시 그린다.
 * - 위젯 목록에 앱 아이콘 대신 위젯 모양을 보여준다.
 * 나중에 추가한 플러그인이 먼저 실행되므로 app.json에서 expo-widgets보다 앞에 둔다.
 */
module.exports = function withMealWidgetInfo(config) {
  return withDangerousMod(config, ['android', (config) => {
    const { projectRoot, platformProjectRoot } = config.modRequest;
    const resPath = path.join(platformProjectRoot, 'app/src/main/res');

    for (const [directory, image] of Object.entries(PREVIEW_IMAGES)) {
      fs.mkdirSync(path.join(resPath, directory), { recursive: true });
      fs.copyFileSync(path.join(projectRoot, image), path.join(resPath, directory, `${PREVIEW_NAME}.png`));
    }

    const infoPath = path.join(resPath, 'xml/meal_widget_info.xml');
    const source = fs.readFileSync(infoPath, 'utf8');
    const updated = source.replace(
      'android:updatePeriodMillis="0"',
      `android:updatePeriodMillis="${REFRESH_INTERVAL_MILLIS}"\n  android:previewImage="@drawable/${PREVIEW_NAME}"`
    );
    if (updated === source) {
      throw new Error('meal_widget_info.xml에서 updatePeriodMillis를 찾지 못했습니다. expo-widgets가 만드는 파일을 확인하세요.');
    }
    fs.writeFileSync(infoPath, updated);
    return config;
  }]);
};

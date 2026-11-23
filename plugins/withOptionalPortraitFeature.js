const { withAndroidManifest } = require('expo/config-plugins');

const FEATURE = 'android.hardware.screen.portrait';

/**
 * `orientation: "portrait"` sets `android:screenOrientation="portrait"`, from which Google Play
 * infers a required `android.hardware.screen.portrait` feature and hides the app from devices
 * that don't report it (some tablets, desktop, Android XR). Declare it optional explicitly so the
 * app stays installable everywhere while still locking to portrait where supported.
 */
module.exports = function withOptionalPortraitFeature(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    const features = manifest['uses-feature'] ?? [];
    const existing = features.find((f) => f.$?.['android:name'] === FEATURE);

    if (existing) {
      existing.$['android:required'] = 'false';
    } else {
      features.push({ $: { 'android:name': FEATURE, 'android:required': 'false' } });
    }

    manifest['uses-feature'] = features;
    return config;
  });
};

const { withAndroidManifest } = require('expo/config-plugins');

/**
 * Viro's plugin writes the key as `com.google.android.ar.API_KEY` (read by the ARCore session),
 * but Viro's native Geospatial code checks `com.google.android.geo.API_KEY` — so add that too.
 */
const withGeoApiKey = (config, key) =>
  withAndroidManifest(config, (c) => {
    const app = c.modResults.manifest.application[0];
    app['meta-data'] = (app['meta-data'] ?? []).filter(
      (m) => m.$['android:name'] !== 'com.google.android.geo.API_KEY',
    );
    app['meta-data'].push({
      $: { 'android:name': 'com.google.android.geo.API_KEY', 'android:value': key },
    });
    return c;
  });

/**
 * Adds the ARCore Geospatial key at build time. The key lives in EAS (`ARCORE_API_KEY`,
 * environment "development"), never in git. Without it the app still builds; AR then falls back
 * to GPS + compass placement.
 */
module.exports = ({ config }) => {
  const key = process.env.ARCORE_API_KEY;
  if (!key) return config;
  return {
    ...config,
    plugins: [
      ...config.plugins.map((p) =>
        Array.isArray(p) && p[0] === '@reactvision/react-viro'
          ? [p[0], { ...p[1], googleCloudApiKey: key, provider: 'arcore' }]
          : p,
      ),
      [withGeoApiKey, key],
    ],
  };
};

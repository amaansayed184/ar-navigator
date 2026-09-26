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
    plugins: config.plugins.map((p) =>
      Array.isArray(p) && p[0] === '@reactvision/react-viro'
        ? [p[0], { ...p[1], googleCloudApiKey: key, provider: 'arcore' }]
        : p,
    ),
  };
};

const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Allow Metro to resolve .mjs ES module files (required by @tabler/icons-react-native)
config.resolver.sourceExts.push('mjs');

// One three.js instance only: pin every `three` import to the same CommonJS build (the 3D navigator).
const threeResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'three') return { type: 'sourceFile', filePath: require.resolve('three') };
  return threeResolve
    ? threeResolve(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
};

// Windows: reading thousands of cache files at once can fail with EMFILE ("too many open files").
// Start with METRO_NO_FILE_CACHE=1 to bundle without the on-disk cache (slower, but always works).
if (process.env.METRO_NO_FILE_CACHE) config.cacheStores = [];

module.exports = withNativeWind(config, { input: './global.css' });

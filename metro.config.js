const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Allow Metro to resolve .mjs ES module files (required by @tabler/icons-react-native)
config.resolver.sourceExts.push('mjs');

// three.js ships both an ES-module and a CommonJS build; depending on who imports it Metro could
// bundle both ("Multiple instances of Three.js being imported"). Pin every `three` import to one file.
const threeEntry = require.resolve('three');
const defaultResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'three') return { type: 'sourceFile', filePath: threeEntry };
  return (defaultResolve ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = withNativeWind(config, { input: './global.css' });

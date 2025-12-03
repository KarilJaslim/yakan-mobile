const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Online mode configuration
if (process.env.EXPO_OFFLINE_MODE === 'false') {
  console.log('🌐 Metro configured for online mode');
}

module.exports = config;

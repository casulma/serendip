const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
// expo-sqlite on web (used only for local previews) ships a wasm build.
config.resolver.assetExts.push("wasm");
module.exports = config;

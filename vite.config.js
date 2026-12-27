export default {
  server: { proxy: { "/api": "http://localhost:3000" } },
  // Embed the decorative farm photograph so the standalone demo stays offline.
  build: { assetsInlineLimit: 250000 },
};

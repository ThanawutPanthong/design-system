export default {
  transpilePackages: ['@design-system/web'],
  productionBrowserSourceMaps: process.env.DESIGN_SYSTEM_BUNDLE_AUDIT === '1',
};

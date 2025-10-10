import type { StorybookConfig } from "@storybook/nextjs-vite";
import path from 'path';

const config: StorybookConfig = {
  "stories": [
    "../src/**/*.mdx",
    "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"
  ],
  "addons": [
    "@chromatic-com/storybook",
    "@storybook/addon-docs",
    "@storybook/addon-onboarding",
    "@storybook/addon-a11y",
    "@storybook/addon-vitest"
  ],
  "framework": {
    "name": "@storybook/nextjs-vite",
    "options": {
      "nextConfigPath": path.resolve(__dirname, '../next.config.mjs')
    }
  },
  "staticDirs": [
    "../public",
    "../src/stories/assets"
  ],
  "viteFinal": async (config) => {
    config.resolve = config.resolve || {};
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      '@': path.resolve(__dirname, '../src'),
      'public': path.resolve(__dirname, '../public'),
      'next/image': path.resolve(__dirname, './mocks/nextImageMock.tsx')
    };

    return {
      ...config,
      plugins: [
        ...(config.plugins || []),
        {
          name: 'image-loader',
          transform(code, id) {
            if (!/\.(svg|png|jpe?g|gif|webp)$/i.test(id)) {
              return null;
            }
            return {
              code: `export default ${JSON.stringify(id)}`,
              map: null
            };
          }
        }
      ]
    };
  }
};
export default config;
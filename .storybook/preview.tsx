import type { Preview } from "@storybook/nextjs-vite";
import React from 'react';
import nextImageMock from './mocks/nextImageMock';

// Mock next/image before any imports use it
const Image = { default: nextImageMock };
(globalThis as any).nextImageMock = Image;

const preview: Preview = {
  parameters: {
    nextjs: {
      appDirectory: true,
      navigation: {
        pathname: '/example',
      },
    },
    actions: { argTypesRegex: "^on[A-Z].*" },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      test: 'todo',
    },
  },
};

export default preview;
import type { Meta, StoryObj } from '@storybook/react';
import { userEvent, within } from '@storybook/testing-library';
import { createStories, createStoryTemplate } from '../utils/storyHelpers';

// Import your component here
import { YourComponent } from '@/components/shared/YourComponent';

const meta = createStories(YourComponent, 'Components/Shared/YourComponent');

export default meta;
type Story = StoryObj<typeof meta>;

export const Default = createStoryTemplate(YourComponent, {
  args: {
    // Add your component props here
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Add interaction tests here
  }
});
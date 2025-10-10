import type { Meta, StoryObj } from '@storybook/react';
import { userEvent, within } from '@storybook/testing-library';

/**
 * Creates a basic story configuration for a component
 * @param component The React component to create stories for
 * @param title The title to use in Storybook's sidebar
 */
export function createStories<T>(
  component: T,
  title: string
): Meta<typeof component> {
  return {
    title: title,
    component: component as any,
    tags: ['autodocs'],
    parameters: {
      layout: 'centered',
    },
  };
}

/**
 * Creates interaction tests for a story
 * @param play The test function to run
 */
export function createInteractionTests(
  play: (context: { canvasElement: HTMLElement }) => Promise<void>
) {
  return async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    await play({ canvasElement });
  };
}

/**
 * Creates a template for component stories
 * @example
 * ```tsx
 * // Button.stories.tsx
 * import { Button } from './Button';
 * import { createStories, createStoryTemplate } from './storyHelpers';
 * 
 * const meta = createStories(Button, 'Components/Button');
 * 
 * export default meta;
 * export const Primary = createStoryTemplate(Button, {
 *   args: { children: 'Click me', variant: 'primary' }
 * });
 * ```
 */
export function createStoryTemplate<T>(
  Component: React.ComponentType<T>,
  options: {
    args?: Partial<T>;
    play?: (context: { canvasElement: HTMLElement }) => Promise<void>;
  }
): StoryObj<typeof Component> {
  return {
    args: options.args,
    play: options.play && createInteractionTests(options.play),
  };
}
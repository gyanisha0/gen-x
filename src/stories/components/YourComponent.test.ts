import { test, expect } from '@storybook/test';

test.describe('Visual Tests', () => {
  test('should match visual snapshot', async ({ page }) => {
    // Navigate to the story
    await page.goto('?path=/story/components-shared-yourcomponent--default');
    
    // Take a screenshot and compare
    const screenshot = await page.screenshot();
    expect(screenshot).toMatchSnapshot('default.png');
  });

  test('should handle interactions correctly', async ({ page }) => {
    await page.goto('?path=/story/components-shared-yourcomponent--default');
    
    // Example: Click a button and verify the visual state
    await page.click('button');
    const screenshot = await page.screenshot();
    expect(screenshot).toMatchSnapshot('clicked.png');
  });

  test('should be responsive', async ({ page }) => {
    await page.goto('?path=/story/components-shared-yourcomponent--default');
    
    // Test different viewport sizes
    for (const size of ['mobile', 'tablet', 'desktop']) {
      switch (size) {
        case 'mobile':
          await page.setViewportSize({ width: 375, height: 667 });
          break;
        case 'tablet':
          await page.setViewportSize({ width: 768, height: 1024 });
          break;
        case 'desktop':
          await page.setViewportSize({ width: 1440, height: 900 });
          break;
      }
      
      const screenshot = await page.screenshot();
      expect(screenshot).toMatchSnapshot(`${size}.png`);
    }
  });
});
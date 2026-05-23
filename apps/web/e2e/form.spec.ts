import { test, expect } from '@playwright/test';

test.describe('GLP-1 Eligibility Form', () => {
  test('Happy Path: Completes Screens 1 to 15 with Eligible result', async ({ page }) => {
    await page.goto('/');

    // Screen 1: Age
    await page.waitForSelector('[data-testid="screen-age"]');
    await page.fill('[data-testid="input-age"]', '30');
    await page.click('[data-testid="btn-next"]');

    // Screen 2: Weight
    await page.waitForSelector('[data-testid="screen-weight"]');
    await page.fill('[data-testid="input-weight"]', '90');
    await page.click('[data-testid="btn-next"]');

    // Screen 3: Height
    await page.waitForSelector('[data-testid="screen-height"]');
    await page.fill('[data-testid="input-height"]', '175');
    await page.click('[data-testid="btn-next"]');

    // Screen 4: BMI Computed (auto-submits)
    await page.waitForSelector('[data-testid="screen-bmi-computed"]');
    // It should automatically move to Pregnancy

    // Screen 5: Pregnancy
    await page.waitForSelector('[data-testid="screen-pregnancy"]');
    await page.click('[data-testid="option-no"]');
    await page.click('[data-testid="btn-next"]');

    // Screen 6: Comorbidities
    await page.waitForSelector('[data-testid="screen-comorbidities"]');
    await page.click('[data-testid="option-none"]');
    await page.click('[data-testid="btn-next"]');

    // Screen 7: Diabetes
    await page.waitForSelector('[data-testid="screen-diabetes"]');
    await page.click('[data-testid="option-no"]');
    await page.click('[data-testid="btn-next"]');

    // Screen 9: Blood Pressure (Screen 8 HbA1c is skipped because no diabetes)
    await page.waitForSelector('[data-testid="screen-blood-pressure"]');
    await page.click('[data-testid="option-bp-normal"]');
    await page.click('[data-testid="btn-next"]');

    // Screen 10: Medications
    await page.waitForSelector('[data-testid="screen-medications"]');
    await page.click('[data-testid="option-med-none"]');
    await page.click('[data-testid="btn-next"]');

    // Screen 11: Smoking
    await page.waitForSelector('[data-testid="screen-smoking"]');
    await page.click('[data-testid="option-smoke-no"]');
    await page.click('[data-testid="btn-next"]');

    // Screen 12: Alcohol
    await page.waitForSelector('[data-testid="screen-alcohol"]');
    await page.click('[data-testid="option-alc-never"]');
    await page.click('[data-testid="btn-next"]');

    // Screen 13: Activity
    await page.waitForSelector('[data-testid="screen-activity"]');
    await page.click('[data-testid="option-act-moderate"]');
    await page.click('[data-testid="btn-next"]');

    // Screen 14: Diet
    await page.waitForSelector('[data-testid="screen-diet"]');
    await page.click('[data-testid="option-diet-balanced"]');
    await page.click('[data-testid="btn-next"]');

    // Screen 15: Evaluation is skipped by backend


    // Terminal Screen: Eligible
    await page.waitForSelector('[data-testid="screen-terminal-eligible"]');
    await expect(page.locator('[data-testid="screen-title-terminal-eligible"]')).toHaveText('Congratulations — You Are Eligible!');
  });

  test('Mid-flow refresh: State is restored', async ({ page }) => {
    await page.goto('/');

    // Screen 1: Age
    await page.waitForSelector('[data-testid="screen-age"]');
    await page.fill('[data-testid="input-age"]', '30');
    await page.click('[data-testid="btn-next"]');

    // Screen 2: Weight
    await page.waitForSelector('[data-testid="screen-weight"]');
    await page.fill('[data-testid="input-weight"]', '90');
    await page.click('[data-testid="btn-next"]');

    // Screen 3: Height
    await page.waitForSelector('[data-testid="screen-height"]');
    
    // Refresh page at Screen 3
    await page.reload();

    // Should still be on Screen 3
    await page.waitForSelector('[data-testid="screen-height"]');
    await expect(page.locator('[data-testid="screen-title-height"]')).toBeVisible();
    
    // Continue
    await page.fill('[data-testid="input-height"]', '175');
    await page.click('[data-testid="btn-next"]');
    await page.waitForSelector('[data-testid="screen-bmi-computed"]');
  });

  test('Terminal State: Underage', async ({ page }) => {
    await page.goto('/');

    // Screen 1: Age < 18
    await page.waitForSelector('[data-testid="screen-age"]');
    await page.fill('[data-testid="input-age"]', '16');
    await page.click('[data-testid="btn-next"]');

    // Terminal Screen: Underage
    await page.waitForSelector('[data-testid="screen-terminal-ineligible-underage"]');
    await expect(page.locator('[data-testid="screen-title-terminal-ineligible-underage"]')).toHaveText('Not Eligible');
  });

  test('Edge Case: Normal and Hypertensive Crisis both selected', async ({ page }) => {
    await page.goto('/');

    // Bypass to Screen 9 (BP)
    await page.waitForSelector('[data-testid="screen-age"]');
    await page.fill('[data-testid="input-age"]', '40');
    await page.click('[data-testid="btn-next"]');

    await page.waitForSelector('[data-testid="screen-weight"]');
    await page.fill('[data-testid="input-weight"]', '100');
    await page.click('[data-testid="btn-next"]');

    await page.waitForSelector('[data-testid="screen-height"]');
    await page.fill('[data-testid="input-height"]', '170');
    await page.click('[data-testid="btn-next"]');

    await page.waitForSelector('[data-testid="screen-bmi-computed"]');
    await page.waitForSelector('[data-testid="screen-pregnancy"]');
    await page.click('[data-testid="option-no"]');
    await page.click('[data-testid="btn-next"]');

    await page.waitForSelector('[data-testid="screen-comorbidities"]');
    await page.click('[data-testid="option-none"]');
    await page.click('[data-testid="btn-next"]');

    await page.waitForSelector('[data-testid="screen-diabetes"]');
    await page.click('[data-testid="option-no"]');
    await page.click('[data-testid="btn-next"]');

    // Screen 9: BP (Select Normal and Crisis)
    await page.waitForSelector('[data-testid="screen-blood-pressure"]');
    await page.click('[data-testid="option-bp-normal"]');
    await page.click('[data-testid="option-bp-crisis"]');
    await page.click('[data-testid="btn-next"]');

    await page.waitForSelector('[data-testid="screen-medications"]');
    await page.click('[data-testid="option-med-none"]');
    await page.click('[data-testid="btn-next"]');

    await page.waitForSelector('[data-testid="screen-smoking"]');
    await page.click('[data-testid="option-smoke-no"]');
    await page.click('[data-testid="btn-next"]');

    await page.waitForSelector('[data-testid="screen-alcohol"]');
    await page.click('[data-testid="option-alc-never"]');
    await page.click('[data-testid="btn-next"]');

    await page.waitForSelector('[data-testid="screen-activity"]');
    await page.click('[data-testid="option-act-moderate"]');
    await page.click('[data-testid="btn-next"]');

    await page.waitForSelector('[data-testid="screen-diet"]');
    await page.click('[data-testid="option-diet-balanced"]');
    await page.click('[data-testid="btn-next"]');

    // Screen 15: Evaluation is skipped by backend

    // Because Crisis was selected, it overrides Normal and triggers Clinical Review (Crisis rule)
    await page.waitForSelector('[data-testid="screen-terminal-review"]');
    await expect(page.locator('[data-testid="screen-title-terminal-review"]')).toHaveText('Clinical Review Required');
  });
});

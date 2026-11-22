import { expect, test } from "@playwright/test"

test("public navigation exposes the learning-resource entry point", async ({
  page,
}) => {
  await page.goto("/")
  await expect(
    page.getByRole("link", { name: "Học liệu" }).first()
  ).toBeVisible()
})

test("solution page presents its primary CTA", async ({ page }) => {
  await page.goto("/hop-giai-phap")
  await expect(page.getByRole("button", { name: /MỞ HỘP/i })).toBeVisible()
  await expect(
    page.getByRole("link", { name: /Khám phá Học Văn/i })
  ).toBeVisible()
})

test("lesson route has a compact reading header", async ({ page }) => {
  await page.goto("/hoc-van")
  const lesson = page.locator("a.lesson-card").first()
  test.skip(!(await lesson.count()), "No published lesson fixture is available")
  await lesson.click()
  await expect(page.locator(".lesson-header")).toBeVisible()
  await expect(page.locator(".back-link")).toBeVisible()
})

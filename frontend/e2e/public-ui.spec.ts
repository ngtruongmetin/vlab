import { expect, test } from "@playwright/test"

test("public navigation exposes learning resources", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("link", { name: "Học liệu" }).first()).toBeVisible()
})

test("solution page presents submission actions", async ({ page }) => {
  await page.goto("/hop-giai-phap")
  await expect(page.getByRole("button", { name: /MỞ HỘP/i })).toBeVisible()
  await expect(page.getByRole("button", { name: /Gửi giải pháp/i }).last()).toBeVisible()
})

test("lesson catalog renders a full search field", async ({ page }) => {
  await page.goto("/hoc-van")
  const search = page.getByPlaceholder("Tìm theo tên bài học hoặc mô tả")
  await expect(search).toBeVisible()
  await expect(search.locator("..")).toHaveCSS("border-top-style", "solid")
})

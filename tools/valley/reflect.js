export async function audit(page) {
  const summary = await page.evaluate(() => {
    const { U } = check
    return {
      cube: U.around.value.toArray(),
      size: U.streetCube.value?.image?.[0]?.width,
      paint: U.horizon.value.toArray(),
      clock: U.clock.value,
    }
  })
  return { summary }
}

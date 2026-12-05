// Размер колонок следует содержимому; свободное место равномерно распределяется
// между всеми промежутками, включая отступы от левого и правого края.
export function distributeColumns(natural, total, fixed = {}, minGap = 24, edge = 12) {
  const widths = natural.map((width, index) => index in fixed ? fixed[index] : Math.max(1, width));
  const flexible = natural.map((_, index) => index).filter((index) => !(index in fixed));
  const gapCount = Math.max(0, natural.length - 1);
  const content = widths.reduce((sum, width) => sum + width, 0);
  const minContent = Math.max(0, total - edge * 2 - minGap * gapCount);
  const flexibleWidth = flexible.reduce((sum, index) => sum + widths[index], 0);
  if (content > minContent && flexibleWidth) {
    const scale = Math.max(0, minContent - (content - flexibleWidth)) / flexibleWidth;
    flexible.forEach((index) => { widths[index] *= scale; });
  }
  return { widths, gap: gapCount ? Math.max(minGap, (total - edge * 2 - widths.reduce((sum, width) => sum + width, 0)) / gapCount) : 0, edge };
}

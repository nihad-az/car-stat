/**
 * Each slot keeps one colour everywhere (card, ranking, chart, table).
 * The actual values live in globals.css so they can change with the theme.
 */
export const carColor = (slot: number) => `var(--car-${slot % 4})`;

/** Room levels are stored as "L3"; people say "Level 3". */
export function levelLabel(level: string) {
  const match = /^L(\d+)$/i.exec(level.trim())
  return match ? `Level ${match[1]}` : `Level ${level}`
}

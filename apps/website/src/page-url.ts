export function pageUrl(path: string): string {
  return new URL(
    `${path.replace(/\/$/, '')}/`,
    'https://components.soundor.dev',
  ).href;
}

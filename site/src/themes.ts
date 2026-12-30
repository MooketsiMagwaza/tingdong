/** The colours of the course and the app. Each part of the home page wears one. `mark` is for the few things that should stand out. */
export const themes: Record<string, { field: string; ink: string; mark: string }> = {
  paper: { field: '#f5eee2', ink: '#1b1918', mark: '#c9440c' },
  green: { field: '#1f4436', ink: '#f5eee2', mark: '#f7a072' },
  orange: { field: '#f05a1a', ink: '#1b1918', mark: '#1b1918' },
  pink: { field: '#f2a9bc', ink: '#1b1918', mark: '#1b1918' },
  black: { field: '#1b1918', ink: '#f5eee2', mark: '#ff7a3d' },
  sage: { field: '#98a68e', ink: '#1b1918', mark: '#1b1918' },
}
export const css = Object.entries(themes)
  .map(([id, t]) => `html:not(.live) [data-theme=${id}],html[data-theme=${id}]{--field:${t.field};--fink:${t.ink};--mark:${t.mark}}`)
  .join('')

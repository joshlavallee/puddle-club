/** The rooms the club can meet in. All free; the choice is saved with the profile. */
export const BACKDROPS = [
  { id: 'clubhouse', label: 'Clubhouse' }, { id: 'greenhouse', label: 'Greenhouse' },
  { id: 'jetty', label: 'Moonlit jetty' }, { id: 'grotto', label: 'Sunken grotto' },
] as const
export type BackdropId = (typeof BACKDROPS)[number]['id']
export const isBackdrop = (value: unknown): value is BackdropId => BACKDROPS.some(({ id }) => id === value)

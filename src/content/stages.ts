export const STAGES = ['intro', 'faith', 'purity', 'prayer', 'life'] as const
export type Stage = (typeof STAGES)[number]

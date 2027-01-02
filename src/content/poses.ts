/** Восемь поз намаза в том порядке, в котором они идут. Отдельно от схемы, чтобы страница не тянула за собой проверку текстов. */
export const POSES = ['takbir', 'qiyam', 'ruku', 'qawma', 'sujud', 'jalsa', 'qada', 'salam'] as const
export type PoseId = (typeof POSES)[number]

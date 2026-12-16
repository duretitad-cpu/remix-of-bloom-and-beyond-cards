export type FlowerKind = 'adey' | 'lily' | 'crinum' | 'poker' | 'thistle' | 'sedum';
export const flowerNames: Record<FlowerKind, string> = {
  adey: 'Adey Abeba', lily: 'Abyssinian Lily', crinum: 'Highland Crinum',
  poker: 'Red Hot Poker', thistle: 'Milk Thistle', sedum: 'Sedum',
};
/** Category first; earning and redemption preferences vary Dine and Shop. */
export function selectFlower(answers: readonly number[]): FlowerKind {
  switch (answers[0]) {
    case 0: return answers[3] === 1 ? 'crinum' : 'lily';
    case 1: return 'poker';
    case 2: return 'adey';
    case 3: return answers[2] === 1 ? 'sedum' : 'thistle';
    default: return 'adey';
  }
}

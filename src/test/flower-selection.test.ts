import { describe, it, expect } from 'vitest';
import { selectFlower } from '@/lib/flower-selection';
describe('Approved six-flower matching', () => {
 it('matches Dine to Abyssinian Lily', () => expect(selectFlower([0,0,0,0])).toBe('lily'));
 it('matches Dine with dining and drinks redemption to Highland Crinum', () => expect(selectFlower([0,0,0,1])).toBe('crinum'));
 it('matches Travel to Red Hot Poker', () => expect(selectFlower([1,0,0,0])).toBe('poker'));
 it('matches Access to Adey Abeba', () => expect(selectFlower([2,0,0,0])).toBe('adey'));
 it('matches Shop to Milk Thistle', () => expect(selectFlower([3,0,0,0])).toBe('thistle'));
 it('matches Shop with grocery earning to Sedum', () => expect(selectFlower([3,0,1,0])).toBe('sedum'));
});

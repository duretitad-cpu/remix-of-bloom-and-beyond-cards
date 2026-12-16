import { describe,it,expect } from 'vitest';
import { canUnlock,questions,cardUrl } from '@/lib/cards';
describe('Physical card journey',()=>{
 it('has exactly five questions',()=>expect(questions).toHaveLength(5));
 it('requires all five answers before AR unlock',()=>{const c={name:'Ana',phone:'+1 555 123 4567'};expect(canUnlock([0,1,2,3],c)).toBe(false);expect(canUnlock([0,1,2,3,0],c)).toBe(true);expect(canUnlock([0,1,2,3,0,1],c)).toBe(false);});
 it('requires a name and phone number instead of an account',()=>{expect(canUnlock([0,1,2,3,0],{name:'',phone:'5551234567'})).toBe(false);expect(canUnlock([0,1,2,3,0],{name:'Ana',phone:'abc'})).toBe(false);expect(canUnlock([0,1,2,3,0],{name:'Ana',phone:'5551234567'})).toBe(true);});
 it('links each card QR to its own quiz',()=>expect(cardUrl('https://bloom.example','card-17')).toBe('https://bloom.example/card/card-17'));
});

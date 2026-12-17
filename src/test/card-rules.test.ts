import { describe,it,expect } from 'vitest';
import { canUnlock,questions,cardUrl } from '@/lib/cards';
describe('Physical card journey',()=>{
 it('has exactly four questions',()=>expect(questions).toHaveLength(4));
 it('requires all four answers before AR unlock',()=>{const c={name:'Ana',phone:'+1 555 123 4567'};expect(canUnlock([0,1,2],c)).toBe(false);expect(canUnlock([0,1,2,3],c)).toBe(true);expect(canUnlock([0,1,2,3,0],c)).toBe(false);});
 it('requires a name and phone number instead of an account',()=>{expect(canUnlock([0,1,2,3],{name:'',phone:'5551234567'})).toBe(false);expect(canUnlock([0,1,2,3],{name:'Ana',phone:'abc'})).toBe(false);expect(canUnlock([0,1,2,3],{name:'Ana',phone:'5551234567'})).toBe(true);});
 it.each(['+251 911 123 456','251911123456','+44 7700 900123','+1 (555) 123-4567'])('accepts international phone number %s',phone=>{expect(canUnlock([0,1,2,3],{name:'Ana',phone})).toBe(true);});
 it('links each card QR to its own quiz',()=>expect(cardUrl('https://bloom.example','card-17')).toBe('https://bloom.example/card/card-17'));
});

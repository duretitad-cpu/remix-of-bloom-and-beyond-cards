import { describe, expect, it } from 'vitest';
import { crmCsv, type BloomContact } from '@/lib/bloom-crm';
describe('CRM spreadsheet safety', () => {
  it('escapes formula-like contacts and includes all quiz details', () => {
    const row: BloomContact = { id: 'id', receipt_id: 'receipt', journey: 'home', name: '=danger', phone: '+251911123456', email: '', contact_type: 'member', notes: 'a "note"', flower: 'Adey', answers: [0,1,2,0], answer_details: { Spending: 'Dine' }, created_at: '2026-12-17T08:00:00Z' };
    const csv = crmCsv([row]);
    expect(csv).toContain('"\'=danger"');
    expect(csv).toContain('"\'+251911123456"');
    expect(csv).toContain('Spending');
    expect(csv).toContain('Dine');
    expect(csv).toContain('a ""note""');
  });
});

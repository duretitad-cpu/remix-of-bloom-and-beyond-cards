import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isOperator } from '@/lib/card-queries';

const { rpcMock } = vi.hoisted(() => ({ rpcMock: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: rpcMock } }));

describe('Operator workspace access', () => {
  beforeEach(() => rpcMock.mockReset());

  it('denies access when there is no signed-in user', async () => {
    await expect(isOperator('')).resolves.toBe(false);
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it('requires the admin role for the signed-in user', async () => {
    rpcMock.mockResolvedValue({ data: true, error: null });
    await expect(isOperator('operator-1')).resolves.toBe(true);
    expect(rpcMock).toHaveBeenCalledWith('has_role', { _user_id: 'operator-1', _role: 'admin' });
  });

  it('does not grant access when the role check fails', async () => {
    rpcMock.mockResolvedValue({ data: null, error: new Error('Role check failed') });
    await expect(isOperator('operator-1')).rejects.toThrow('Role check failed');
  });
});

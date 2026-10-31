// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ org: [] as any[], venue: [] as any[], allowedRoles: ['manager-a'], roleIds: [] as string[], error: false }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/supabase/serviceRole', () => ({ createServiceRoleClient: () => ({ from: (table: string) => {
  const filters: Record<string, any> = {}; const q: any = {
    select: () => q, eq: (key: string, value: any) => { filters[key] = value; return q; },
    in: (_key: string, ids: string[]) => { state.roleIds = ids; return q; },
    then: (resolve: any, reject: any) => {
      const rows = table === 'role_permissions' ? state.allowedRoles.filter(id => state.roleIds.includes(id)).map(() => ({ permissions: { key: 'approval.decide' } })) :
        (table === 'organization_memberships' ? state.org : state.venue).filter(row => Object.entries(filters).every(([key,value]) => row[key] === value));
      return Promise.resolve({ data: rows, error: state.error ? { message: 'db failure' } : null }).then(resolve, reject);
    },
  }; return q;
} }) }));
import { assertScopedPermission } from '@/lib/auth/scoped-permissions';
const context: any = { userId: 'caller', isPlatformOwner: false, suspendedAt: null, permissions: ['approval.decide'] };
beforeEach(() => {
  state.org = []; state.error = false; state.roleIds = [];
  state.venue = [
    { user_id: 'caller', organization_id: 'org-a', venue_id: 'venue-a', status: 'active', role_id: 'manager-a' },
    { user_id: 'caller', organization_id: 'org-a', venue_id: 'venue-b', status: 'active', role_id: 'viewer-b' },
    { user_id: 'caller', organization_id: 'org-b', venue_id: 'venue-c', status: 'active', role_id: 'manager-c' },
  ];
});
it('does not carry permissions from an allowed venue to a sibling venue', async () => {
  await assertScopedPermission(context,'org-a','venue-a','approval.decide');
  await expect(assertScopedPermission(context,'org-a','venue-b','approval.decide')).rejects.toThrow('Permission denied');
  expect(state.roleIds).toEqual(['viewer-b']);
});
it('does not carry organization permissions to another organization', async () => {
  state.org = [{ user_id: 'caller', organization_id: 'org-b', status: 'active', role_id: 'manager-a' }];
  state.venue = [];
  await expect(assertScopedPermission(context,'org-a',null,'approval.decide')).rejects.toThrow('Permission denied');
});
it('rejects missing or suspended memberships and permission lookup errors', async () => {
  state.venue[0].status = 'suspended';
  await expect(assertScopedPermission(context,'org-a','venue-a','approval.decide')).rejects.toThrow();
  state.error = true;
  await expect(assertScopedPermission(context,'org-a','venue-a','approval.decide')).rejects.toThrow();
});
it('rejects absent, suspended and development-bypass contexts', async () => {
  for (const ctx of [null,{...context,suspendedAt:new Date()},{...context,userId:'dev-user-bypass',isPlatformOwner:true}]) {
    await expect(assertScopedPermission(ctx,'org-a','venue-a','approval.decide')).rejects.toThrow();
  }
});
it('permits a verified platform owner', async () => {
  await assertScopedPermission({...context,isPlatformOwner:true},'org-a','venue-a','approval.decide');
});

// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ user: null as any, owner: false }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/auth/canonical-resolver', () => ({ resolvePostLoginDestination: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: (url: string) => { throw new Error(`redirect:${url}`); } }));
vi.mock('next/headers', () => ({ cookies: async () => ({ toString: () => 'sb-fake-auth-token=unverified' }) }));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({
  auth: { getUser: async () => ({ data: { user: state.user }, error: null }) },
  from: () => { const q: any = { select: () => q, eq: () => q, single: async () => ({ data: { is_platform_owner: state.owner, email: 'test@test.invalid' } }) }; return q; },
}) }));
import { requireUser } from '@/lib/auth/guards';
import { requireAuth } from '@/lib/auth/permissions';
beforeEach(() => { state.user = null; state.owner = false; vi.unstubAllEnvs(); });
it.each(['development','production'])('rejects invalid sessions despite bypass env and forged cookies in %s', async env => {
  vi.stubEnv('NODE_ENV',env); vi.stubEnv('DISABLE_AUTH_GATE','true');
  await expect(requireUser()).rejects.toThrow('redirect:/auth/login');
  vi.unstubAllEnvs();
});
it('the legacy permission helper fails closed instead of returning a dummy user', async () => {
  await expect(requireAuth()).rejects.toThrow('Unauthorized');
});
it('preserves a verified authenticated identity', async () => {
  state.user = { id:'real-user', email:'real@test.invalid' };
  expect(await requireUser()).toMatchObject({ id:'real-user', isPlatformOwner:false });
});

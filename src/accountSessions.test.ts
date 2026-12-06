import { describe, expect, it, vi } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import type { AuthChangeEvent, Session, SupabaseClient, User } from '@supabase/supabase-js';
import { createAccountManager } from './accountSessions';

const member = (id: string): User => ({ id, email: `${id}@example.com`, user_metadata: { name: id }, app_metadata: {}, aud: 'authenticated', created_at: '2026-12-01T10:00:00Z' });
function memoryStorage() {
  const values = new Map<string, string>();
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); }, removeItem: (key: string) => { values.delete(key); } };
}
function fixture(initial: Record<string, User | null> = { primary: member('a') }, shared = memoryStorage(), tab = memoryStorage(), callback = false, initialEvents = false, callbackAccount?: string, delays: Record<string, Promise<void>> = {}) {
  const clients = new Map<string, { client: SupabaseClient; emit: (event: AuthChangeEvent, user: User | null) => void; signOut: ReturnType<typeof vi.fn>; detect: boolean }>();
  const manager = createAccountManager((slot, detect) => {
    let user = initial[slot] ?? null;
    let listener: (event: AuthChangeEvent, session: Session | null) => void = () => {};
    const emit = (event: AuthChangeEvent, next: User | null) => { user = next; listener(event, user ? { user } as Session : null); };
    const signOut = vi.fn(async () => { emit('SIGNED_OUT', null); return { error: null }; });
    const client = { auth: {
      getSession: async () => { await delays[slot]; if (initialEvents) emit('INITIAL_SESSION', user); return { data: { session: user ? { user } : null }, error: null }; },
      onAuthStateChange: (callback: typeof listener) => { listener = callback; return { data: { subscription: { unsubscribe: () => { listener = () => {}; } } } }; },
      signOut, dispose: async () => {},
    } } as unknown as SupabaseClient;
    clients.set(slot, { client, emit, signOut, detect });
    return client;
  }, shared, tab, callback, callbackAccount);
  return { manager, clients, shared, tab };
}

describe('separate account sessions', () => {
  it('keeps a locally added login when another tab account restoration finishes later', async () => {
    let resume!: () => void;
    const pending = new Promise<void>(resolve => { resume = resolve; });
    const slot = '00000000-0000-4000-8000-000000000002';
    const { manager, clients, shared } = fixture({ primary: member('a'), [slot]: member('b') }, memoryStorage(), memoryStorage(), false, false, undefined, { [slot]: pending });
    await manager.start();
    shared.setItem('gym-note-accounts-v1', JSON.stringify({ slots: ['primary', slot] }));
    const syncing = manager.syncRegistry();
    manager.addAccount(); const added = manager.getSnapshot().login!.slot;
    clients.get(added)!.emit('SIGNED_IN', member('c'));
    resume(); await syncing;
    expect(manager.getSnapshot().active?.user.id).toBe('c');
    expect(manager.getSnapshot().accounts.map(account => account.user.id).sort()).toEqual(['a', 'b', 'c']);
  });
  it('uses the slot in an older email link even after another account requests a newer link', async () => {
    const first = fixture(); await first.manager.start(); first.manager.addAccount();
    const original = first.manager.getSnapshot().login!.slot;
    first.manager.prepareEmailLink(original); first.manager.cancelLogin(); first.manager.addAccount();
    const newer = first.manager.getSnapshot().login!.slot;
    first.manager.prepareEmailLink(newer);
    const reload = fixture({ primary: member('a') }, first.shared, memoryStorage(), true, false, original);
    await reload.manager.start();
    expect(reload.clients.get(original)!.detect).toBe(true);
    expect(reload.clients.get(newer)!.detect).toBe(false);
  });
  it('keeps the selected account when another INITIAL_SESSION arrives first during reload', async () => {
    const shared = memoryStorage(); const tab = memoryStorage();
    const slot = '00000000-0000-4000-8000-000000000002';
    shared.setItem('gym-note-accounts-v1', JSON.stringify({ slots: ['primary', slot], lastActive: slot }));
    const { manager } = fixture({ primary: member('a'), [slot]: member('b') }, shared, tab, false, true);
    await manager.start();
    expect(manager.getSnapshot().active?.user.id).toBe('b');
  });
  it('uses independent SDK token storage and authorization headers for two actual clients', async () => {
    const shared = memoryStorage(); const clients: SupabaseClient[] = [];
    const token = (id: string) => `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ sub: id, exp: Math.floor(Date.now() / 1000) + 3600 }))}.test`;
    const authorizations: string[] = [];
    const manager = createAccountManager((slot) => {
      const client = createClient('https://gym.test', 'publishable-test', { auth: { storage: shared, storageKey: `sdk-${slot}`, persistSession: true, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch: async (input, init) => {
        const url = new URL(String(input));
        if (url.pathname.endsWith('/token')) {
          const id = JSON.parse(String(init?.body)).email.split('@')[0];
          return new Response(JSON.stringify({ access_token: token(id), refresh_token: `refresh-${id}`, token_type: 'bearer', expires_in: 3600, user: member(id) }), { headers: { 'Content-Type': 'application/json' } });
        }
        authorizations.push(new Headers(init?.headers).get('Authorization') ?? '');
        return new Response('[]', { headers: { 'Content-Type': 'application/json' } });
      } } });
      clients.push(client); return client;
    }, shared, memoryStorage());
    try {
      await manager.start();
      await manager.getSnapshot().login!.client.auth.signInWithPassword({ email: 'a@example.com', password: 'test-only' });
      const original = shared.getItem('sdk-primary');
      manager.addAccount();
      const second = manager.getSnapshot().login!;
      await second.client.auth.signInWithPassword({ email: 'b@example.com', password: 'test-only' });
      expect(shared.getItem('sdk-primary')).toBe(original);
      expect(shared.getItem(`sdk-${second.slot}`)).toContain('refresh-b');
      expect(shared.getItem('gym-note-accounts-v1')).not.toContain('refresh-b');
      await manager.getSnapshot().active!.client.from('logs').select('*');
      manager.switchAccount('primary');
      await manager.getSnapshot().active!.client.from('logs').select('*');
      expect(authorizations).toEqual([`Bearer ${token('b')}`, `Bearer ${token('a')}`]);
    } finally { manager.dispose(); await Promise.all(clients.map(client => client.auth.dispose())); }
  });
  it('restores the original session without moving its tokens into a new key', async () => {
    const { manager, clients, shared } = fixture();
    await manager.start();
    expect(manager.getSnapshot().active?.user.id).toBe('a');
    expect(clients.has('primary')).toBe(true);
    expect(shared.getItem('gym-note-accounts-v1')).not.toContain('access_token');
  });
  it('keeps the active account signed in while another login is attempted or cancelled', async () => {
    const { manager, clients } = fixture(); await manager.start();
    manager.addAccount();
    const login = manager.getSnapshot().login!;
    expect(login.slot).not.toBe('primary');
    expect(manager.getSnapshot().active?.user.id).toBe('a');
    clients.get(login.slot)!.emit('INITIAL_SESSION', null);
    manager.cancelLogin();
    expect(manager.getSnapshot().active?.user.id).toBe('a');
    expect(manager.getSnapshot().login).toBeNull();
    expect(clients.get('primary')!.signOut).not.toHaveBeenCalled();
  });
  it('switches accounts without replacing or signing out either session', async () => {
    const { manager, clients } = fixture(); await manager.start(); manager.addAccount();
    const slot = manager.getSnapshot().login!.slot;
    clients.get(slot)!.emit('SIGNED_IN', member('b'));
    expect(manager.getSnapshot().active?.user.id).toBe('b');
    expect(manager.getSnapshot().accounts.map(account => account.user.id)).toEqual(['a', 'b']);
    manager.switchAccount('primary');
    clients.get(slot)!.emit('TOKEN_REFRESHED', member('b'));
    clients.get(slot)!.emit('SIGNED_IN', member('b'));
    expect(manager.getSnapshot().active?.user.id).toBe('a');
    expect(clients.get(slot)!.signOut).not.toHaveBeenCalled();
  });
  it('logs out only the selected account and falls back to another open account', async () => {
    const { manager, clients } = fixture(); await manager.start(); manager.addAccount();
    const slot = manager.getSnapshot().login!.slot;
    clients.get(slot)!.emit('SIGNED_IN', member('b'));
    await manager.signOut();
    expect(clients.get(slot)!.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(clients.get('primary')!.signOut).not.toHaveBeenCalled();
    expect(manager.getSnapshot().active?.user.id).toBe('a');
  });
  it('restores several accounts after reload and keeps a separate active account per tab', async () => {
    const { manager, clients, shared, tab } = fixture(); await manager.start(); manager.addAccount();
    const slot = manager.getSnapshot().login!.slot;
    clients.get(slot)!.emit('SIGNED_IN', member('b')); manager.switchAccount('primary');
    const reload = fixture({ primary: member('a'), [slot]: member('b') }, shared, tab);
    await reload.manager.start();
    expect(reload.manager.getSnapshot().active?.user.id).toBe('a');
    expect(reload.manager.getSnapshot().accounts).toHaveLength(2);
    reload.manager.switchAccount(slot);
    expect(manager.getSnapshot().active?.user.id).toBe('a');
  });
  it('routes email callbacks to the originating client, without other clients consuming them', async () => {
    const first = fixture(); await first.manager.start(); first.manager.addAccount();
    const slot = first.manager.getSnapshot().login!.slot;
    first.manager.prepareEmailLink(slot);
    const reload = fixture({ primary: member('a') }, first.shared, memoryStorage(), true);
    await reload.manager.start();
    expect(reload.clients.get(slot)!.detect).toBe(true);
    expect(reload.clients.get('primary')!.detect).toBe(false);
    reload.clients.get(slot)!.emit('PASSWORD_RECOVERY', member('b'));
    expect(reload.manager.getSnapshot().active?.user.id).toBe('b');
    expect(reload.manager.getSnapshot().recovery).toBe(true);
  });
  it('deduplicates another login to an account that is already open', async () => {
    const { manager, clients } = fixture(); await manager.start(); manager.addAccount();
    const slot = manager.getSnapshot().login!.slot;
    clients.get(slot)!.emit('SIGNED_IN', member('a'));
    expect(manager.getSnapshot().accounts).toHaveLength(1);
    expect(manager.getSnapshot().active?.user.id).toBe('a');
  });
  it('drops an expired background account without interrupting the active user', async () => {
    const { manager, clients } = fixture(); await manager.start(); manager.addAccount();
    const slot = manager.getSnapshot().login!.slot;
    clients.get(slot)!.emit('SIGNED_IN', member('b'));
    manager.switchAccount('primary');
    clients.get(slot)!.emit('SIGNED_OUT', null);
    expect(manager.getSnapshot().accounts).toHaveLength(1);
    expect(manager.getSnapshot().active?.user.id).toBe('a');
  });
});

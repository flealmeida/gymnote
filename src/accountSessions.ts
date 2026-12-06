import type { AuthChangeEvent, Session, SupabaseClient, User } from '@supabase/supabase-js';

export const ACCOUNT_REGISTRY = 'gym-note-accounts-v1';
const ACTIVE_ACCOUNT = 'gym-note-active-account';
const EMAIL_ACCOUNT = 'gym-note-email-account';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export interface OpenAccount { slot: string; user: User; client: SupabaseClient }
interface Entry { slot: string; user: User | null; client: SupabaseClient; unsubscribe: () => void }
export interface AccountsState {
  ready: boolean; accounts: OpenAccount[]; active: OpenAccount | null;
  login: { slot: string; client: SupabaseClient } | null; recovery: boolean; error: string;
}

export function createAccountManager(factory: (slot: string, detectCallback: boolean) => SupabaseClient, shared: Store, tab: Store, hasCallback = false, callbackAccount?: string) {
  const entries = new Map<string, Entry>();
  const listeners = new Set<() => void>();
  let state: AccountsState = { ready: false, accounts: [], active: null, login: null, recovery: false, error: '' };
  let activeSlot = tab.getItem(ACTIVE_ACCOUNT) ?? '';
  let loginSlot: string | null = null;
  let recoverySlot: string | null = null;
  const explicitCallback = callbackAccount && /^(?:primary|[a-f\d-]{36})$/.test(callbackAccount) ? callbackAccount : null;
  let callbackSlot = hasCallback ? explicitCallback || shared.getItem(EMAIL_ACCOUNT) || activeSlot || null : null;
  let started: Promise<void> | null = null;
  function registry(): { slots: string[]; lastActive?: string } {
    try {
      const value = JSON.parse(shared.getItem(ACCOUNT_REGISTRY) ?? 'null');
      if (Array.isArray(value?.slots)) return { slots: value.slots.filter((slot: unknown) => typeof slot === 'string' && /^(?:primary|[a-f\d-]{36})$/.test(slot)), lastActive: value.lastActive };
    } catch { /* Start with the original session if the registry is missing or malformed. */ }
    return { slots: ['primary'] };
  }
  function persist() {
    shared.setItem(ACCOUNT_REGISTRY, JSON.stringify({ slots: [...entries.keys()], lastActive: activeSlot }));
    if (activeSlot) tab.setItem(ACTIVE_ACCOUNT, activeSlot);
    else tab.removeItem(ACTIVE_ACCOUNT);
  }
  function publish() {
    const accounts = [...entries.values()].flatMap(entry => entry.user ? [{ slot: entry.slot, user: entry.user, client: entry.client }] : []);
    // During startup, another client's INITIAL_SESSION may arrive before the selected one.
    if (state.ready && !accounts.some(account => account.slot === activeSlot)) activeSlot = accounts[0]?.slot ?? '';
    const active = accounts.find(account => account.slot === activeSlot) ?? null;
    const login = entries.get(loginSlot ?? '') ?? (!active ? entries.values().next().value : null);
    state = { ...state, accounts, active, login: login ? { slot: login.slot, client: login.client } : null, recovery: Boolean(active && recoverySlot === active.slot) };
    listeners.forEach(listener => listener());
  }
  function remove(slot: string, logout: boolean) {
    const entry = entries.get(slot);
    if (!entry) return;
    entry.unsubscribe(); entries.delete(slot);
    // Auth callbacks must stay synchronous; do not await another auth call while its lock is held.
    void Promise.resolve().then(async () => {
      if (logout) await entry.client.auth.signOut({ scope: 'local' });
    }).catch(() => {}).finally(() => entry.client.auth.dispose());
  }
  function changed(slot: string, event: AuthChangeEvent, session: Session | null) {
    const entry = entries.get(slot);
    if (!entry) return;
    entry.user = session?.user ?? null;
    const completedLogin = entry.user && (slot === loginSlot || slot === callbackSlot);
    if (completedLogin || event === 'PASSWORD_RECOVERY') {
      activeSlot = slot; loginSlot = null; callbackSlot = null;
      if (shared.getItem(EMAIL_ACCOUNT) === slot) shared.removeItem(EMAIL_ACCOUNT);
    }
    if (event === 'PASSWORD_RECOVERY') recoverySlot = slot;
    if (event === 'SIGNED_OUT' && recoverySlot === slot) recoverySlot = null;
    if (entry.user && completedLogin) {
      for (const other of entries.values()) if (other.slot !== slot && other.user?.id === entry.user.id) remove(other.slot, true);
    }
    publish();
    if (completedLogin || event === 'SIGNED_OUT') persist();
  }
  function add(slot: string) {
    if (entries.has(slot)) return entries.get(slot)!;
    const client = factory(slot, hasCallback && slot === callbackSlot);
    const entry: Entry = { slot, client, user: null, unsubscribe: () => {} };
    entries.set(slot, entry);
    const { data: { subscription } } = client.auth.onAuthStateChange((event, session) => changed(slot, event, session));
    entry.unsubscribe = () => subscription.unsubscribe();
    return entry;
  }
  async function restore(entry: Entry) {
    const { data, error } = await entry.client.auth.getSession();
    if (!entries.has(entry.slot)) return;
    if (error) state = { ...state, error: 'Could not restore a saved account. Please sign in again.' };
    entry.user = data.session?.user ?? null;
  }
  const manager = {
    getSnapshot: () => state,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    start(): Promise<void> {
      if (started) return started;
      started = (async () => {
        const saved = registry();
        activeSlot ||= saved.lastActive ?? saved.slots[0] ?? 'primary';
        if (hasCallback) callbackSlot ??= activeSlot;
        const slots = new Set([...saved.slots, ...(callbackSlot ? [callbackSlot] : [])]);
        if (!slots.size) slots.add('primary');
        await Promise.all([...slots].map(slot => restore(add(slot))));
        if (callbackSlot && entries.get(callbackSlot)?.user) { activeSlot = callbackSlot; callbackSlot = null; }
        state = { ...state, ready: true }; publish(); persist();
      })().catch(() => { state = { ...state, ready: true, error: 'Could not open saved accounts. Reload and try again.' }; publish(); });
      return started;
    },
    addAccount() {
      loginSlot = crypto.randomUUID(); add(loginSlot); persist(); publish();
    },
    cancelLogin() {
      if (loginSlot && !entries.get(loginSlot)?.user && shared.getItem(EMAIL_ACCOUNT) !== loginSlot) remove(loginSlot, false);
      loginSlot = null; publish(); persist();
    },
    switchAccount(slot: string) {
      if (!entries.get(slot)?.user) return;
      activeSlot = slot; loginSlot = null; recoverySlot = null; publish(); persist();
    },
    prepareEmailLink(slot: string) { shared.setItem(EMAIL_ACCOUNT, slot); },
    finishRecovery() { recoverySlot = null; publish(); },
    async signOut() {
      const account = state.active;
      if (!account) return;
      const { error } = await account.client.auth.signOut({ scope: 'local' });
      if (error) throw error;
    },
    async syncRegistry() {
      const slots = registry().slots;
      await Promise.all(slots.filter(slot => !entries.has(slot)).map(slot => restore(add(slot))));
      // Another tab or a local login may change the registry while getSession is pending.
      const currentSlots = registry().slots;
      for (const slot of entries.keys()) if (!currentSlots.includes(slot)) remove(slot, false);
      publish();
    },
    dispose() { for (const entry of entries.values()) { entry.unsubscribe(); void entry.client.auth.dispose(); } entries.clear(); listeners.clear(); },
  };
  return manager;
}

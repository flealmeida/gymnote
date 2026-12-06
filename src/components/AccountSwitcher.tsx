export interface AccountOption { slot: string; email: string }
export function AccountSwitcher({ accounts, activeSlot, onSwitch, compact = false }: { accounts: AccountOption[]; activeSlot: string; onSwitch: (slot: string) => void; compact?: boolean }) {
  if (accounts.length < 2) return null;
  return <nav className={`account-switcher ${compact ? 'account-switcher-compact' : ''}`} aria-label="Open accounts">
    {accounts.map(account => <button key={account.slot} type="button" className={`account-chip ${account.slot === activeSlot ? 'selected' : ''}`} aria-pressed={account.slot === activeSlot} aria-label={`${account.slot === activeSlot ? 'Current account' : 'Switch to'} ${account.email}`} title={account.email} onClick={() => onSwitch(account.slot)}><span className="account-chip-initial" aria-hidden="true">{account.email[0]?.toUpperCase()}</span><span>{account.email}</span></button>)}
  </nav>;
}

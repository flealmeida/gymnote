import { expect, it } from 'vitest';
import { accountEmailRedirect } from './authRedirect';

it('keeps the deployed base path and carries the correct account in each email link', () => {
  expect(accountEmailRedirect('https://flealmeida.github.io/gymnote/?code=old#/history', 'primary')).toBe('https://flealmeida.github.io/gymnote/?auth_account=primary');
  expect(accountEmailRedirect('http://127.0.0.1:4174/#/split/Back', 'second')).toBe('http://127.0.0.1:4174/?auth_account=second');
});

import { isMailboxHostedByProvider } from './social-email-verification.js';

describe('isMailboxHostedByProvider()', () => {
  it.each([
    { email: 'foo@gmail.com' },
    { email: 'foo@GoogleMail.com' },
    { email: 'foo@acme.com', rawData: { hd: 'Acme.com' } },
  ])('should trust Google for $email', (userInfo) => {
    expect(isMailboxHostedByProvider('google', { id: 'foo', ...userInfo })).toBe(true);
  });

  it.each([
    { email: 'foo@acme.com' },
    { email: 'foo@acme.com', rawData: { hd: 'other.com' } },
    { email: 'foo@acme.com', rawData: { hd: true } },
    { email: 'gmail.com@acme.com' },
    {},
  ])('should not trust Google for %p', (userInfo) => {
    expect(isMailboxHostedByProvider('google', { id: 'foo', ...userInfo })).toBe(false);
  });

  it('should not trust another provider', () => {
    expect(isMailboxHostedByProvider('github', { id: 'foo', email: 'foo@gmail.com' })).toBe(false);
  });
});

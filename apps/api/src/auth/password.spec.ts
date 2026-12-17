import { hashSecret, verifySecret } from './password.js';

describe('password hashing', () => {
  it('verifies the right secret and rejects a wrong one', async () => {
    const stored = await hashSecret('corect horse');
    expect(stored).toMatch(/^scrypt\$/);
    expect(await verifySecret('corect horse', stored)).toBe(true);
    expect(await verifySecret('wrong', stored)).toBe(false);
  });

  it('salts every hash', async () => {
    expect(await hashSecret('1234')).not.toBe(await hashSecret('1234'));
  });

  it('rejects malformed hashes', async () => {
    expect(await verifySecret('x', 'not-a-hash')).toBe(false);
  });
});

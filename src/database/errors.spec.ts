import { isDatabaseUnavailable } from './errors.js';

const withCode = (code: string) => Object.assign(new Error('x'), { code });

describe('isDatabaseUnavailable', () => {
  it.each(['ECONNREFUSED', '08006', '28P01', '3D000', '53300', '57014'])(
    '%s is unavailable',
    (code) => {
      expect(isDatabaseUnavailable(withCode(code))).toBe(true);
    },
  );

  it('knows the pool timing out', () => {
    expect(
      isDatabaseUnavailable(
        new Error('timeout exceeded when trying to connect'),
      ),
    ).toBe(true);
  });

  it.each(['42P01', '23505', '22P02'])(
    '%s is a query problem, not an outage',
    (code) => {
      expect(isDatabaseUnavailable(withCode(code))).toBe(false);
    },
  );
});

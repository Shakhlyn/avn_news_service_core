import { hostName } from './trusted-host.js';

describe('hostName', () => {
  it.each([
    ['news-api.avnbd.org', 'news-api.avnbd.org'],
    ['LOCALHOST:8800', 'localhost'],
    ['[::1]:8800', '[::1]'],
    ['[::1]', '[::1]'],
    [undefined, ''],
  ])('%s -> %s', (header, expected) => {
    expect(hostName(header)).toBe(expected);
  });
});

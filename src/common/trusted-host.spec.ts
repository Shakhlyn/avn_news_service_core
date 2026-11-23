import { hostName } from './trusted-host.js';

describe('hostName', () => {
  it.each([
    ['news-api.avnbd.org', 'news-api.avnbd.org'],
    ['LOCALHOST:8100', 'localhost'],
    ['[::1]:8100', '[::1]'],
    ['[::1]', '[::1]'],
    [undefined, ''],
  ])('%s -> %s', (header, expected) => {
    expect(hostName(header)).toBe(expected);
  });
});

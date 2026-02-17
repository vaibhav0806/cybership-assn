import { describe, it, expect } from 'vitest';
import { UpsAuthManager } from '../../src/carriers/ups/ups-auth.js';
import { createFetchMock, jsonRoute } from '../helpers/fetch-mock.js';
import { TEST_UPS_CONFIG } from '../helpers/test-data.js';
import tokenFixture from '../fixtures/ups-oauth-token-success.json';
import { AuthenticationError, NetworkError, MalformedResponseError } from '../../src/types/errors.js';

describe('UpsAuthManager', () => {
  it('should acquire a token on first call', async () => {
    const mock = createFetchMock({
      routes: [jsonRoute('POST', '/security/v1/oauth/token', 200, tokenFixture)],
    });

    const auth = new UpsAuthManager(TEST_UPS_CONFIG, mock.fetch);
    const token = await auth.getAccessToken();

    expect(token).toBe(tokenFixture.access_token);
    expect(mock.callCount).toBe(1);
  });

  it('should cache the token on subsequent calls', async () => {
    const mock = createFetchMock({
      routes: [jsonRoute('POST', '/security/v1/oauth/token', 200, tokenFixture)],
    });

    const auth = new UpsAuthManager(TEST_UPS_CONFIG, mock.fetch);
    await auth.getAccessToken();
    await auth.getAccessToken();
    await auth.getAccessToken();

    expect(mock.callCount).toBe(1);
  });

  it('should deduplicate concurrent requests', async () => {
    const mock = createFetchMock({
      routes: [jsonRoute('POST', '/security/v1/oauth/token', 200, tokenFixture)],
    });

    const auth = new UpsAuthManager(TEST_UPS_CONFIG, mock.fetch);
    const [t1, t2, t3] = await Promise.all([
      auth.getAccessToken(),
      auth.getAccessToken(),
      auth.getAccessToken(),
    ]);

    expect(t1).toBe(tokenFixture.access_token);
    expect(t2).toBe(t1);
    expect(t3).toBe(t1);
    expect(mock.callCount).toBe(1);
  });

  it('should re-acquire after invalidation', async () => {
    const mock = createFetchMock({
      routes: [jsonRoute('POST', '/security/v1/oauth/token', 200, tokenFixture)],
    });

    const auth = new UpsAuthManager(TEST_UPS_CONFIG, mock.fetch);
    await auth.getAccessToken();
    auth.invalidate();
    await auth.getAccessToken();

    expect(mock.callCount).toBe(2);
  });

  it('should throw AuthenticationError on 401', async () => {
    const mock = createFetchMock({
      routes: [jsonRoute('POST', '/security/v1/oauth/token', 401, { error: 'unauthorized' })],
    });

    const auth = new UpsAuthManager(TEST_UPS_CONFIG, mock.fetch);
    await expect(auth.getAccessToken()).rejects.toThrow(AuthenticationError);
  });

  it('should throw NetworkError on fetch failure', async () => {
    const failFetch = async () => {
      throw new Error('DNS lookup failed');
    };

    const auth = new UpsAuthManager(TEST_UPS_CONFIG, failFetch as any);
    await expect(auth.getAccessToken()).rejects.toThrow(NetworkError);
  });

  it('should throw MalformedResponseError on bad response shape', async () => {
    const mock = createFetchMock({
      routes: [jsonRoute('POST', '/security/v1/oauth/token', 200, { unexpected: true })],
    });

    const auth = new UpsAuthManager(TEST_UPS_CONFIG, mock.fetch);
    await expect(auth.getAccessToken()).rejects.toThrow(MalformedResponseError);
  });
});

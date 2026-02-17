import type { UpsConfig } from './ups-config.js';
import type { UpsTokenResponse } from './types/ups-auth.types.js';
import { UpsTokenResponseSchema } from './schemas/ups-auth.schema.js';
import { AuthenticationError, MalformedResponseError, NetworkError } from '../../types/errors.js';

const TOKEN_SAFETY_BUFFER_MS = 60_000;

export type FetchFn = (input: string | URL, init?: RequestInit) => Promise<Response>;

export class UpsAuthManager {
  private cachedToken: UpsTokenResponse | null = null;
  private cachedAt: number = 0;
  private inflightRequest: Promise<UpsTokenResponse> | null = null;

  constructor(
    private readonly config: UpsConfig,
    private readonly fetchFn: FetchFn = fetch,
  ) {}

  async getAccessToken(): Promise<string> {
    if (this.isTokenValid()) {
      return this.cachedToken!.access_token;
    }

    if (this.inflightRequest) {
      const token = await this.inflightRequest;
      return token.access_token;
    }

    this.inflightRequest = this.acquireToken();
    try {
      const token = await this.inflightRequest;
      return token.access_token;
    } finally {
      this.inflightRequest = null;
    }
  }

  invalidate(): void {
    this.cachedToken = null;
    this.cachedAt = 0;
  }

  private isTokenValid(): boolean {
    if (!this.cachedToken) return false;
    const expiresInMs = Number(this.cachedToken.expires_in) * 1_000;
    const elapsed = Date.now() - this.cachedAt;
    return elapsed < expiresInMs - TOKEN_SAFETY_BUFFER_MS;
  }

  private async acquireToken(): Promise<UpsTokenResponse> {
    const url = `${this.config.baseUrl}/security/v1/oauth/token`;
    const credentials = Buffer.from(
      `${this.config.clientId}:${this.config.clientSecret}`,
    ).toString('base64');

    let response: Response;
    try {
      response = await this.fetchFn(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${credentials}`,
        },
        body: 'grant_type=client_credentials',
      });
    } catch (error) {
      throw new NetworkError('Failed to reach UPS OAuth endpoint', {
        cause: error,
        carrierId: 'ups',
      });
    }

    if (!response.ok) {
      throw new AuthenticationError(
        `UPS OAuth failed with status ${response.status}`,
        { carrierId: 'ups' },
      );
    }

    const body = await response.json();
    const parsed = UpsTokenResponseSchema.safeParse(body);
    if (!parsed.success) {
      throw new MalformedResponseError('Invalid UPS OAuth response shape', {
        cause: parsed.error,
        carrierId: 'ups',
      });
    }

    this.cachedToken = parsed.data;
    this.cachedAt = Date.now();
    return parsed.data;
  }
}

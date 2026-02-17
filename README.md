# Cybership

A shipping carrier integration service in TypeScript that wraps carrier rating APIs (starting with UPS). Architected for extensibility to additional carriers (FedEx, USPS, DHL) and operations (labels, tracking, address validation).

## Quick Start

```bash
npm install
cp .env.example .env   # fill in your UPS credentials
```

```ts
import { createRateShoppingService } from './src/index.js';

const service = createRateShoppingService();

// Get rates from UPS only
const quotes = await service.getRates('ups', {
  shipper:  { name: 'Warehouse', streetLines: ['123 Main St'], city: 'Atlanta', stateCode: 'GA', postalCode: '30301', countryCode: 'US' },
  shipFrom: { name: 'Warehouse', streetLines: ['123 Main St'], city: 'Atlanta', stateCode: 'GA', postalCode: '30301', countryCode: 'US' },
  shipTo:   { name: 'Customer',  streetLines: ['456 Oak Ave'],  city: 'New York', stateCode: 'NY', postalCode: '10001', countryCode: 'US' },
  packages: [{ weight: { value: 5, unit: 'LBS' }, dimensions: { length: 10, width: 8, height: 6, unit: 'IN' } }],
});

// Shop across all registered carriers (sorted by price)
const result = await service.shopRates(request);
// result.quotes  — RateQuote[] sorted cheapest-first
// result.errors  — any carriers that failed
```

## Architecture

**Pattern:** Strategy — a `CarrierAdapter` interface that each carrier implements. A `CarrierRegistry` holds adapters, and a `RateShoppingService` orchestrates calls.

```
src/
  types/          Domain types (Address, Package, RateRequest, RateQuote, errors)
  schemas/        Zod validation schemas
  core/           CarrierAdapter interface, CarrierRegistry, RateShoppingService
  carriers/ups/   UPS-specific: OAuth, HTTP client, rate mapper, adapter
  config.ts       Env-based config loader
  index.ts        Public API barrel + factory
```

Domain types are carrier-agnostic. Each carrier has its own types, schemas, and pure mapper functions. Carrier-specific knowledge never leaks outside the carrier's directory.

## Adding a New Carrier

Create `src/carriers/<name>/` with:

1. Types mirroring the carrier's raw API
2. Zod schemas for response validation
3. Auth manager (if needed)
4. HTTP client
5. Rate mapper (pure functions: domain ↔ carrier)
6. Adapter implementing `CarrierAdapter`

Register it in `src/config.ts` and `src/index.ts`. No existing carrier or core code needs to change.

## Error Handling

11 concrete error classes extending `CarrierError`, each with a `code` discriminant for programmatic handling:

| Error | Code | When |
|-------|------|------|
| `AuthenticationError` | `AUTHENTICATION_ERROR` | OAuth failure, 401/403 |
| `ValidationError` | `VALIDATION_ERROR` | Invalid request data |
| `NetworkError` | `NETWORK_ERROR` | Connection failure |
| `TimeoutError` | `TIMEOUT_ERROR` | Request exceeded timeout |
| `HttpClientError` | `HTTP_CLIENT_ERROR` | 4xx without structured body |
| `HttpServerError` | `HTTP_SERVER_ERROR` | 5xx |
| `RateLimitError` | `RATE_LIMIT_ERROR` | 429 |
| `MalformedResponseError` | `MALFORMED_RESPONSE_ERROR` | Response doesn't match schema |
| `CarrierApiError` | `CARRIER_API_ERROR` | 4xx with carrier error body |
| `OperationNotSupportedError` | `OPERATION_NOT_SUPPORTED_ERROR` | Unimplemented operation |
| `ConfigurationError` | `CONFIGURATION_ERROR` | Missing env vars |

```ts
try {
  await service.getRates('ups', request);
} catch (err) {
  if (err instanceof CarrierError) {
    switch (err.code) {
      case 'RATE_LIMIT_ERROR': // back off and retry
      case 'TIMEOUT_ERROR':    // retry with longer timeout
      case 'CARRIER_API_ERROR': // check err.apiErrorCode
    }
  }
}
```

## UPS Integration Details

- **Auth:** OAuth 2.0 client credentials with in-memory token caching (60s safety buffer) and concurrent request deduplication
- **HTTP Client:** Bearer token injection, `AbortController` timeout, automatic 401 retry (invalidate token → re-acquire → retry once), Zod response validation
- **Rate Mapper:** Pure functions converting domain ↔ UPS Rating API types, handling string↔number conversions, service code mapping, and `Rate` vs `Shop` request options

## Testing

```bash
npm test            # run all tests
npm run test:watch  # watch mode
npm run typecheck   # tsc --noEmit
```

46 tests across 6 suites. All HTTP is stubbed via a custom `createFetchMock()` utility (no mocking library) — every class accepts `fetchFn` via constructor DI.

| Suite | Tests | Coverage |
|-------|-------|----------|
| UPS rate mapper | 10 | Domain ↔ UPS mapping |
| Zod schemas | 9 | Input validation |
| UPS auth | 7 | Token lifecycle |
| UPS rate shopping | 7 | End-to-end rate flow |
| UPS error handling | 8 | Error classification |
| Multi-carrier orchestration | 5 | Registry, shop-all, partial failures |

## Configuration

| Env Variable | Required | Default |
|-------------|----------|---------|
| `UPS_CLIENT_ID` | Yes | — |
| `UPS_CLIENT_SECRET` | Yes | — |
| `UPS_BASE_URL` | No | `https://onlinetools.ups.com` |
| `UPS_ACCOUNT_NUMBER` | No | — |
| `UPS_TIMEOUT_MS` | No | `10000` |

## What I'd Improve Given More Time

- **Additional carriers:** Implement FedEx, USPS, and DHL adapters to prove the extensibility of the strategy pattern in practice.
- **Additional operations:** Add `purchaseLabel()`, `trackShipment()`, and `validateAddress()` to the `CarrierAdapter` interface with default `OperationNotSupportedError` throws, then implement them per carrier.
- **Retry with backoff:** The HTTP client currently retries only on 401. Adding exponential backoff for 429 (using the `Retry-After` header) and transient 5xx errors would improve resilience.
- **Persistent token storage:** The OAuth token is cached in-memory only. For serverless or multi-instance deployments, storing tokens in Redis or a similar shared cache would avoid redundant OAuth calls.
- **Rate response caching:** Cache rate quotes for identical requests with a short TTL to reduce API calls and latency for repeated lookups.
- **Structured logging:** Add a logger interface (e.g. pino) with correlation IDs per request for observability in production.
- **Integration tests against UPS sandbox:** The current tests use stubbed HTTP. Adding an optional test suite that hits the real UPS sandbox would catch API contract drift.
- **CI pipeline:** GitHub Actions workflow for type checking, testing, and publishing.

## Tech Stack

- **Runtime:** Node 20+ (native `fetch`)
- **Language:** TypeScript (strict mode)
- **Validation:** Zod
- **Testing:** Vitest
- **Dependencies:** `zod` (single runtime dep)

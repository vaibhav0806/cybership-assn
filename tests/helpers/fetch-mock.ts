interface MockRoute {
  method: string;
  urlPattern: string | RegExp;
  handler: (url: string, init?: RequestInit) => Promise<MockResponse> | MockResponse;
}

interface MockResponse {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
  delay?: number;
}

interface FetchMockOptions {
  routes: MockRoute[];
  defaultStatus?: number;
}

export interface FetchMock {
  fetch: (input: string | URL, init?: RequestInit) => Promise<Response>;
  calls: Array<{ url: string; init?: RequestInit }>;
  callCount: number;
}

export function createFetchMock(options: FetchMockOptions): FetchMock {
  const calls: Array<{ url: string; init?: RequestInit }> = [];

  const fetchFn = async (input: string | URL, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    calls.push({ url, init });

    // Check abort signal
    if (init?.signal?.aborted) {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }

    for (const route of options.routes) {
      const methodMatch =
        route.method.toUpperCase() === (init?.method?.toUpperCase() ?? 'GET');
      const urlMatch =
        route.urlPattern instanceof RegExp
          ? route.urlPattern.test(url)
          : url.includes(route.urlPattern);

      if (methodMatch && urlMatch) {
        const result = await route.handler(url, init);

        if (result.delay) {
          await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(resolve, result.delay);
            init?.signal?.addEventListener('abort', () => {
              clearTimeout(timer);
              const err = new Error('The operation was aborted');
              err.name = 'AbortError';
              reject(err);
            });
          });
        }

        const headers = new Headers(result.headers);
        return new Response(JSON.stringify(result.body), {
          status: result.status,
          headers,
        });
      }
    }

    return new Response(JSON.stringify({ error: 'No matching route' }), {
      status: options.defaultStatus ?? 404,
    });
  };

  return {
    fetch: fetchFn,
    calls,
    get callCount() {
      return calls.length;
    },
  };
}

// Shorthand for a simple JSON response route
export function jsonRoute(
  method: string,
  urlPattern: string | RegExp,
  status: number,
  body: unknown,
  options?: { headers?: Record<string, string>; delay?: number },
): MockRoute {
  return {
    method,
    urlPattern,
    handler: () => ({
      status,
      body,
      headers: options?.headers,
      delay: options?.delay,
    }),
  };
}

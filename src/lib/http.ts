type FetchOpts = {
  timeoutMs?: number;
  retries?: number;
  headers?: Record<string, string>;
};

export async function fetchJSON<T>(url: string, opts: FetchOpts = {}): Promise<T> {
  const { timeoutMs = 10_000, retries = 0, headers = {} } = opts;

  let lastErr: any;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: {
          accept: 'application/json',
          'user-agent': 'appli-crypto/1.0 (+local)',
          ...headers
        },
        signal: ctrl.signal
      } as RequestInit);
      clearTimeout(t);

      if (!res.ok) {
        const text = await res.text().catch(() => '');
        const err: any = new Error(`Upstream ${res.status} ${res.statusText} for ${url} - ${text.slice(0, 200)}`);
        (err.status = res.status);
        throw err;
      }
      return await res.json() as T;
    } catch (e) {
      clearTimeout(t);
      lastErr = e;
      if (attempt === retries) break;
      await new Promise(r => setTimeout(r, 350 * (attempt + 1)));
    }
  }
  throw lastErr;
}
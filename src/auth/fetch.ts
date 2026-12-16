/** One bounded attempt. A timed-out mutation is never retried automatically. */
export const REQUEST_TIMEOUT_MS = 20_000;
export function boundedFetch(
  fetcher: typeof fetch = fetch,
  timeout = REQUEST_TIMEOUT_MS,
): typeof fetch {
  return async (input, init) => {
    const upstream =
      init?.signal ??
      (typeof Request !== "undefined" && input instanceof Request
        ? input.signal
        : undefined);
    const controller = new AbortController();
    const abort = () => controller.abort(upstream?.reason);
    if (upstream?.aborted) abort();
    else upstream?.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(
      () =>
        controller.abort(
          new DOMException(
            "La conexión tardó demasiado. Revisa el estado antes de repetir la operación.",
            "TimeoutError",
          ),
        ),
      timeout,
    );
    try {
      return await fetcher(input, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
      upstream?.removeEventListener("abort", abort);
    }
  };
}

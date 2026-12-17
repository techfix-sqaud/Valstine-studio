import { mockPolyglotProvider } from "../lib/polyglot/mock-provider";
import type { PolyglotDataProvider } from "../lib/polyglot/provider";

/**
 * Returns the active `PolyglotDataProvider`. Mock now — swapping in a real
 * backend later is a one-line change here (e.g. picking a real HTTP-backed
 * implementation behind a feature flag or env var); no other file in
 * `polyglot/` or the `use-*` hooks that consume this needs to change.
 */
export function usePolyglotProvider(): PolyglotDataProvider {
  return mockPolyglotProvider;
}

'use client';

import { useState } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { ApiError } from '@/lib/api';

const FINAL_ERRORS = ['bad_request', 'signed_out', 'not_allowed', 'not_found'];

function shouldRetry(failures: number, error: Error) {
  return failures < 2 && !(error instanceof ApiError && FINAL_ERRORS.includes(error.code));
}

function makeClient() {
  return new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: shouldRetry } } });
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(makeClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

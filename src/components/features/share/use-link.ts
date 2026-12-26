'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { callApi } from '@/lib/api';
import type { LinkState, OpenFile } from '@/lib/contract';
import { readFileKey } from '@/lib/crypto/file-key';

import { decryptWhole, readWhole } from './read-whole';

/** Arriving takes far longer than decrypting, so it gets most of the bar. */
const ARRIVED = 0.9;

export type Screen =
  | { name: 'gone' | 'password' | 'ask_once' | 'failed' }
  | { name: 'keyless'; isWrong: boolean }
  | { name: 'signed_out' | 'not_invited'; signIn: string }
  | { name: 'loading' | 'decrypting'; progress: number }
  | { name: 'file'; file: OpenFile; address: string; saveAddress: string };

type Loading =
  | { step: 'busy'; progress: number }
  | { step: 'keyless'; isWrong: boolean }
  | { step: 'failed' }
  | { step: 'done'; address: string };

const START: Loading = { step: 'busy', progress: 0 };

/** Signing in leaves this page, and the key in the address would be lost. */
function storedKey(code: string) {
  return `key-${code}`;
}

export function keepKey(code: string) {
  if (location.hash.length > 1) sessionStorage.setItem(storedKey(code), location.hash.slice(1));
}

function putKeyInAddress(key: string) {
  history.replaceState(null, '', `#${key}`);
}

function takeKey(code: string) {
  if (location.hash.length > 1) return location.hash.slice(1);
  const kept = sessionStorage.getItem(storedKey(code)) ?? '';
  sessionStorage.removeItem(storedKey(code));
  if (kept) putKeyInAddress(kept);
  return kept;
}

function screenOf(state: LinkState, loading: Loading): Screen {
  switch (state.status) {
    case 'gone':
    case 'password':
      return { name: state.status };
    case 'signed_out':
    case 'not_invited':
      return { name: state.status, signIn: state.signIn };
    case 'limited':
      if (loading.step === 'failed') return { name: 'failed' };
      return state.opensLeft === 1 ? { name: 'ask_once' } : { name: 'loading', progress: 0 };
    case 'open': {
      const { file } = state;
      if (!mustReadWhole(file)) {
        return { name: 'file', file, address: file.raw, saveAddress: `${file.raw}?download` };
      }
      if (loading.step === 'done') {
        return { name: 'file', file, address: loading.address, saveAddress: loading.address };
      }
      if (loading.step === 'busy') {
        return { name: file.encrypted ? 'decrypting' : 'loading', progress: loading.progress };
      }
      if (loading.step === 'keyless') return { name: 'keyless', isWrong: loading.isWrong };
      return { name: 'failed' };
    }
  }
}

function mustReadWhole({ encrypted, isLast }: OpenFile) {
  return encrypted || isLast;
}

/** Follows a link from the first answer to the file. */
export function useLink(code: string, first: LinkState) {
  const [state, setState] = useState(first);
  const [loading, setLoading] = useState<Loading>(START);
  const whole = useRef<Promise<Blob> | null>(null);
  const counting = useRef<Promise<void> | null>(null);

  /** Answers `false` when the key does not fit the file. */
  const load = useCallback(async (file: OpenFile, keyText: string) => {
    const key = file.encrypted ? await readFileKey(keyText) : null;
    if (file.encrypted && !key) {
      setLoading({ step: 'keyless', isWrong: false });
      return false;
    }

    setLoading(START);
    whole.current ??= readWhole(file, (done) => setLoading({ step: 'busy', progress: key ? done * ARRIVED : done }));
    const arrived = await whole.current.catch(() => null);
    if (!arrived) {
      whole.current = null;
      setLoading({ step: 'failed' });
      return true;
    }

    const readable = key
      ? await decryptWhole(arrived, key, (done) =>
          setLoading({ step: 'busy', progress: ARRIVED + done * (1 - ARRIVED) })
        ).catch(() => null)
      : arrived;
    if (!readable) {
      setLoading({ step: 'keyless', isWrong: false });
      return false;
    }
    setLoading({ step: 'done', address: URL.createObjectURL(readable) });
    return true;
  }, []);

  const open = useCallback(
    async (password?: string) => setState(await callApi<LinkState>('POST', `/open/${code}`, { password })),
    [code]
  );

  const start = useCallback(() => {
    if (state.status === 'open' && mustReadWhole(state.file)) void load(state.file, takeKey(code));
    if (state.status === 'limited' && state.opensLeft > 1) {
      // Each request uses one open, so two must never run at once.
      counting.current ??= open()
        .catch(() => setLoading({ step: 'failed' }))
        .finally(() => {
          counting.current = null;
        });
    }
  }, [code, load, open, state]);

  useEffect(() => {
    start();
    // Someone who pastes the full link over this one only changes the part after the #.
    addEventListener('hashchange', start);
    return () => removeEventListener('hashchange', start);
  }, [start]);

  /** Takes the full link, or only its key. */
  async function tryKey(text: string) {
    const key = text.trim().split('#').at(-1)!;
    if (state.status !== 'open') return;
    if (await load(state.file, key)) putKeyInAddress(key);
    else setLoading({ step: 'keyless', isWrong: true });
  }

  function retry() {
    setLoading(START);
    start();
  }

  return { screen: screenOf(state, loading), open, tryKey, retry };
}

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ApiError, apiFetch, errorMessage, isDenied } from '../api/client';
import type { ApiOptions, ApiRequest } from '../api/client';
import type { Credentials, LoginResult, SignedInUser } from '../api/types';

type AuthState =
  | { status: 'checking' }
  | { status: 'unavailable'; message: string }
  | { status: 'guest'; message?: string }
  | { status: 'signed-in'; user: SignedInUser };

interface SessionScope {
  controller: AbortController;
  csrf?: string;
  userId?: number;
}

interface AuthValue {
  state: AuthState;
  signIn: (credentials: Credentials) => Promise<void>;
  signOut: () => Promise<void>;
  retry: () => void;
  request: ApiRequest;
}

const AuthContext = createContext<AuthValue | null>(null);

function newScope(): SessionScope {
  return { controller: new AbortController() };
}

async function withCsrf<T>(scope: SessionScope, path: string, options: ApiOptions): Promise<T> {
  const getToken = async () => {
    const result = await apiFetch<{ csrf_token: string }>('/auth/csrf/', { signal: options.signal });
    scope.csrf = result.csrf_token;
    return result.csrf_token;
  };
  const token = scope.csrf ?? await getToken();
  try {
    return await apiFetch<T>(path, options, token);
  } catch (error) {
    // A different tab may rotate the cookie. Retry only a rejected CSRF check.
    if (!(error instanceof ApiError) || error.status !== 403 || !/csrf/i.test(error.message)) throw error;
    return apiFetch<T>(path, options, await getToken());
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const scopeRef = useRef<SessionScope | null>(null);
  if (!scopeRef.current) scopeRef.current = newScope();
  const [state, setState] = useState<AuthState>({ status: 'checking' });
  const [attempt, setAttempt] = useState(0);

  const clearSession = useCallback((scope: SessionScope, message?: string) => {
    if (scopeRef.current !== scope) return;
    scope.controller.abort();
    scopeRef.current = newScope();
    setState({ status: 'guest', message });
  }, []);

  const checkSession = useCallback(async (scope: SessionScope, signal?: AbortSignal) => {
    const signals = signal ? [scope.controller.signal, signal] : [scope.controller.signal];
    const combinedSignal = AbortSignal.any(signals);
    try {
      const user = await apiFetch<SignedInUser>('/auth/me/', { signal: combinedSignal });
      if (combinedSignal.aborted) return;
      if (scope.userId !== undefined && scope.userId !== user.id) {
        clearSession(scope, 'The browser session changed. Sign in again.');
        return;
      }
      scope.userId = user.id;
      setState((previous) => previous.status === 'signed-in'
        && previous.user.id === user.id && previous.user.role === user.role
        && previous.user.username === user.username ? previous : { status: 'signed-in', user });
    } catch (error) {
      if (combinedSignal.aborted) return;
      if (isDenied(error)) {
        clearSession(scope, scope.userId === undefined ? undefined : 'Your session ended. Sign in again.');
        return;
      }
      throw error;
    }
  }, [clearSession]);

  useEffect(() => {
    const controller = new AbortController();
    const scope = scopeRef.current!;
    void checkSession(scope, controller.signal).catch((error) => {
      if (!controller.signal.aborted) setState({ status: 'unavailable', message: errorMessage(error) });
    });
    return () => controller.abort();
  }, [attempt, checkSession]);

  const signedIn = state.status === 'signed-in';
  useEffect(() => {
    if (!signedIn) return;
    const controller = new AbortController();
    const scope = scopeRef.current!;
    let inFlight = false;
    const recheck = async () => {
      if (inFlight || document.hidden || scope.controller.signal.aborted) return;
      inFlight = true;
      try {
        await checkSession(scope, controller.signal);
      } catch {
        // A connection outage is different from a rejected session.
      } finally {
        inFlight = false;
      }
    };
    const timer = window.setInterval(() => void recheck(), 4_000);
    const checkOnReturn = () => void recheck();
    window.addEventListener('focus', checkOnReturn);
    window.addEventListener('pageshow', checkOnReturn);
    document.addEventListener('visibilitychange', checkOnReturn);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', checkOnReturn);
      window.removeEventListener('pageshow', checkOnReturn);
      document.removeEventListener('visibilitychange', checkOnReturn);
    };
  }, [signedIn, checkSession]);

  const request: ApiRequest = useCallback(async <T,>(path: string, options: ApiOptions = {}) => {
    const scope = scopeRef.current!;
    const signal = options.signal
      ? AbortSignal.any([options.signal, scope.controller.signal])
      : scope.controller.signal;
    const requestOptions = { ...options, signal };
    try {
      return options.method && options.method !== 'GET'
        ? await withCsrf<T>(scope, path, requestOptions)
        : await apiFetch<T>(path, requestOptions);
    } catch (error) {
      if (isDenied(error) && !signal.aborted) {
        try {
          await checkSession(scope);
        } catch {
          clearSession(scope, 'Your access could not be verified. Sign in again.');
        }
      }
      throw error;
    }
  }, [checkSession, clearSession]);

  const signIn = useCallback(async (credentials: Credentials) => {
    const scope = scopeRef.current!;
    const result = await withCsrf<LoginResult>(scope, '/auth/login/', {
      method: 'POST', body: credentials, signal: scope.controller.signal,
    });
    if (scope.controller.signal.aborted) return;
    scope.csrf = result.csrf_token;
    scope.userId = result.user.id;
    setState({ status: 'signed-in', user: result.user });
  }, []);

  const signOut = useCallback(async () => {
    const scope = scopeRef.current!;
    try {
      await request<void>('/auth/logout/', { method: 'POST' });
    } catch (error) {
      if (scopeRef.current === scope) throw error;
    }
    clearSession(scope);
  }, [clearSession, request]);

  const retry = () => {
    setState({ status: 'checking' });
    setAttempt((value) => value + 1);
  };

  return <AuthContext.Provider value={{ state, signIn, signOut, retry, request }}>
    {children}
  </AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider is required.');
  return value;
}

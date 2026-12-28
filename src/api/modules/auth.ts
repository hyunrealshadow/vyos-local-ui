import { queryOptions } from '@tanstack/react-query';
import { AuthTokenDocument } from '@/graphql/generated/graphql';
import { vyosHttp } from '@/api/http';
import type { LoginRequest, LoginResponse, PublicRouterInfo } from '@/api/types';

export function setAuthToken(token: string | null): void {
  vyosHttp.setToken(token);
}

export async function getPublicInfo(): Promise<PublicRouterInfo> {
  if (vyosHttp.isMock) {
    return {
      banner: 'Welcome to VyOS',
      hostname: 'router.example.com',
      version: '1.4.0',
    };
  }
  return vyosHttp.getJson<PublicRouterInfo>('/info');
}

export async function login(req: LoginRequest): Promise<LoginResponse> {
  const username = req.username.trim();
  const password = req.password;

  if (!username || !password) {
    throw new Error('INVALID_CREDENTIALS');
  }

  if (vyosHttp.isMock) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    if (password === 'wrong' || password === 'invalid') {
      throw new Error('INVALID_CREDENTIALS');
    }
    return {
      token: 'mock-session-token',
      user: {
        username,
        initial: username.charAt(0).toUpperCase(),
        role: 'admin',
      },
    };
  }

  const data = await vyosHttp.execute(AuthTokenDocument, { username, password });
  const authResult = data.AuthToken;
  const result = authResult?.data?.result as
    | { token?: string; user?: string; full_name?: string }
    | null
    | undefined;
  const token = result?.token;
  if (!authResult?.success || !token) {
    throw new Error('INVALID_CREDENTIALS');
  }

  const resolvedUser = result?.user || username;
  const fullName = result?.full_name?.trim() || undefined;
  const initialSource = fullName || resolvedUser;
  const parts = initialSource.trim().split(/\s+/).filter(Boolean);
  const initial =
    parts.length >= 2
      ? `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase()
      : initialSource.charAt(0).toUpperCase();

  vyosHttp.setToken(token);
  return {
    token,
    user: {
      username: resolvedUser,
      fullName,
      initial,
    },
  };
}

export const publicInfoQueryOptions = () =>
  queryOptions({
    queryKey: ['publicInfo'] as const,
    queryFn: () => getPublicInfo(),
    staleTime: 60_000,
    retry: false,
  });

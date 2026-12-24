import { mockDashboardData } from './mockData';
import {
  mapVyosDashboard,
  type VyosDashboardGraphqlPayload,
  type VyosGraphqlEnvelope,
} from './vyosMapper';
import type { DashboardData, LoginRequest, LoginResponse } from './types';

export interface VyosApiEnvelope<T = unknown> {
  success: boolean;
  data: T | null;
  error: string | null;
}

export class AuthExpiredError extends Error {
  constructor(message = 'AUTH_EXPIRED') {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const API_PREFIX = '/api';

const DASHBOARD_QUERY = `
query DashboardOverview {
  SystemStatus { success errors data { result } }
  ShowSummaryCpu { success errors data { result } }
  ShowCpu { success errors data { result } }
  ShowStorage { success errors data { result } }
  r4: ShowSummaryRoute(data: { family: inet }) { success errors data { result } }
  r6: ShowSummaryRoute(data: { family: inet6 }) { success errors data { result } }
  ShowSummaryBgp { success errors data { result } }
  ShowConnectionsSummaryIpsec { success errors data { result } }
  ShowServerPoolStatisticsDhcp { success errors data { result } }
  ShowSessionsAccelppp { success errors data { result } }
}
`;

export class VyosApiClient {
  private readonly baseUrl: string;
  private readonly useMock: boolean;
  private authToken: string | null = null;

  constructor(baseUrl = API_PREFIX, useMock = USE_MOCK) {
    this.baseUrl = baseUrl;
    this.useMock = useMock;
  }

  get isMock(): boolean {
    return this.useMock;
  }

  setToken(token: string | null) {
    this.authToken = token;
  }

  async graphql<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
    const res = await fetch(`${this.baseUrl}/graphql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this.authToken ? { Authorization: `Bearer ${this.authToken}` } : {}),
      },
      body: JSON.stringify({ query, variables }),
    });

    if (!res.ok) {
      throw new Error(`VyOS API request failed (${res.status} ${res.statusText})`);
    }
    const json = (await res.json()) as { data?: T; errors?: Array<{ message?: string }> };
    if (json.errors?.length) {
      throw new Error(json.errors[0]?.message || 'GraphQL request error');
    }
    if (!json.data) {
      throw new Error('Empty response from VyOS GraphQL API');
    }
    return json.data;
  }

  async login(req: LoginRequest): Promise<LoginResponse> {
    const username = req.username.trim();
    const password = req.password;

    if (!username || !password) {
      throw new Error('INVALID_CREDENTIALS');
    }

    if (this.useMock) {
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

    const data = await this.graphql<{
      AuthToken?: VyosGraphqlEnvelope<{ token?: string; user?: string; full_name?: string }>;
    }>(
      `mutation AuthToken($username: String!, $password: String!) {
        AuthToken(data: { username: $username, password: $password }) {
          success
          errors
          data { result }
        }
      }`,
      { username, password },
    );

    const authResult = data.AuthToken;
    const token = authResult?.data?.result?.token;
    if (!authResult?.success || !token) {
      throw new Error('INVALID_CREDENTIALS');
    }

    const resolvedUser = authResult.data?.result?.user || username;
    this.setToken(token);
    return {
      token,
      user: {
        username: resolvedUser,
        initial: resolvedUser.charAt(0).toUpperCase(),
      },
    };
  }

  async getDashboardData(): Promise<DashboardData> {
    if (this.useMock) {
      return mockDashboardData;
    }

    const payload = await this.graphql<VyosDashboardGraphqlPayload>(DASHBOARD_QUERY);
    const sysErrors = payload.SystemStatus?.errors ?? [];
    if (
      sysErrors.some(
        (e) =>
          e.toLowerCase().includes('not authenticated') ||
          e.toLowerCase().includes('expired token'),
      )
    ) {
      throw new AuthExpiredError();
    }

    return mapVyosDashboard(payload);
  }
}

export const vyosApi = new VyosApiClient();

import { mockDashboardData } from './mockData';
import {
  mapRoutesTable,
  mapVyosDashboard,
  parseVrfConfig,
  type VyosDashboardGraphqlPayload,
  type VyosGraphqlEnvelope,
  type VyosRawRouteEntry,
} from './vyosMapper';
import type {
  DashboardData,
  LoginRequest,
  LoginResponse,
  PublicRouterInfo,
  RouteEntry,
  VrfSummary,
} from './types';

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
const API_PREFIX = (import.meta.env.VITE_API_BASE || '').replace(/\/+$/, '');

const DASHBOARD_QUERY = `
query DashboardOverview {
  SystemStatus { success errors data { result } }
  ShowSummaryCpu { success errors data { result } }
  ShowCpu { success errors data { result } }
  cpuDetail: Show(data: { path: ["hardware", "cpu", "detail"] }) { success errors data { result } }
  ShowStorage { success errors data { result } }
  r4: ShowSummaryRoute(data: { family: inet }) { success errors data { result } }
  r6: ShowSummaryRoute(data: { family: inet6 }) { success errors data { result } }
  ShowSummaryBgp { success errors data { result } }
  ShowConnectionsSummaryIpsec { success errors data { result } }
  ShowServerPoolStatisticsDhcp(data: { family: inet }) { success errors data { result } }
  dhcpCfg: ShowConfig(data: { path: ["service", "dhcp-server"] }) { success errors data { result } }
  l2tpStats: ShowStatisticsAccelppp(data: { protocol: "l2tp" }) { success errors data { result } }
  pptpStats: ShowStatisticsAccelppp(data: { protocol: "pptp" }) { success errors data { result } }
  ovpnServer: ShowOpenvpn(data: { mode: server }) { success errors data { result } }
  ovpnS2s: ShowOpenvpn(data: { mode: site_to_site }) { success errors data { result } }
  ovpnClient: ShowOpenvpn(data: { mode: client }) { success errors data { result } }
  ovpnCfg: ShowConfig(data: { path: ["interfaces", "openvpn"] }) { success errors data { result } }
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

  async getPublicInfo(): Promise<PublicRouterInfo> {
    if (this.useMock) {
      return {
        banner: 'Welcome to VyOS',
        hostname: 'router.example.com',
        version: '1.4.0',
      };
    }

    const res = await fetch(`${this.baseUrl}/info`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
      throw new Error(`VyOS /info request failed (${res.status})`);
    }

    // VyOS /info may return Content-Type: text/html; parse raw text as JSON safely
    const raw = await res.text();
    const parsed = JSON.parse(raw) as VyosApiEnvelope<PublicRouterInfo>;
    if (!parsed.success || !parsed.data) {
      throw new Error(parsed.error || 'Failed to read router info');
    }
    return parsed.data;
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
    const fullName = authResult.data?.result?.full_name?.trim() || undefined;
    const initialSource = fullName || resolvedUser;
    const parts = initialSource.trim().split(/\s+/).filter(Boolean);
    const initial =
      parts.length >= 2
        ? `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase()
        : initialSource.charAt(0).toUpperCase();
    this.setToken(token);
    return {
      token,
      user: {
        username: resolvedUser,
        fullName,
        initial,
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

  async getRoutes(family: 'inet' | 'inet6', vrf?: string): Promise<RouteEntry[]> {
    const vrfArg = vrf && vrf !== 'default' ? `, vrf: "${vrf}"` : '';
    const data = await this.graphql<{
      ShowRoute?: VyosGraphqlEnvelope<VyosRawRouteEntry[]>;
    }>(
      `query RoutesList {
        ShowRoute(data: { family: ${family}${vrfArg} }) {
          success
          errors
          data { result }
        }
      }`,
    );

    const errs = data.ShowRoute?.errors ?? [];
    if (
      errs.some(
        (e) =>
          e.toLowerCase().includes('not authenticated') ||
          e.toLowerCase().includes('expired token'),
      )
    ) {
      throw new AuthExpiredError();
    }

    if (!data.ShowRoute?.success) {
      throw new Error(errs[0] || 'Failed to load routes');
    }

    return mapRoutesTable(data.ShowRoute.data?.result);
  }

  async getVrfs(): Promise<VrfSummary[]> {
    const data = await this.graphql<{
      ShowConfig?: VyosGraphqlEnvelope<string>;
    }>(
      `query VrfConfig {
        ShowConfig(data: { path: ["vrf"] }) {
          success
          errors
          data { result }
        }
      }`,
    );

    if (!data.ShowConfig?.success) {
      return [];
    }
    return parseVrfConfig(data.ShowConfig.data?.result);
  }
}

export const vyosApi = new VyosApiClient();

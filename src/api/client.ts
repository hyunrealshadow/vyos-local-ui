import {
  AuthTokenDocument,
  ConfigureCommandsDocument,
  DashboardOverviewDocument,
  InterfaceDetailDocument,
  InterfacesConfigDocument,
  InterfacesOverviewDocument,
  RoutesListDocument,
  RoutingTablesConfigDocument,
  VrfConfigDocument,
  VrfOverviewDocument,
  type FamilyRoute,
  type TypedDocumentString,
} from '@/graphql/generated/graphql';
import { mockDashboardData } from './mockData';
import { normalizeRoutePrefix } from '@/components/routing/utils';
import {
  mapInterfaceDetail,
  mapInterfacesOverview,
  mapRoutesTable,
  mapVrfOverview,
  mapVyosDashboard,
  mergeRoutingTables,
  parseInterfaceNamesConfig,
  parseVrfConfig,
  type InterfacesOverviewGraphqlPayload,
  type VrfOverviewGraphqlPayload,
  type VyosDashboardGraphqlPayload,
  type VyosRawRouteEntry,
} from './vyosMapper';
import type {
  CreateRoutingTableInput,
  CreateStaticRouteInput,
  CreateVrfInput,
  DashboardData,
  InterfaceDetailInfo,
  InterfacesOverviewData,
  LoginRequest,
  LoginResponse,
  PublicRouterInfo,
  RouteEntry,
  RoutingTableInfo,
  VrfOverviewData,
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

export class WriteApiUnavailableError extends Error {
  constructor(public readonly commands: string[]) {
    super('VYOS_WRITE_API_UNAVAILABLE');
    this.name = 'WriteApiUnavailableError';
  }
}

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const API_PREFIX = (import.meta.env.VITE_API_BASE || '').replace(/\/+$/, '');

function isAuthExpired(errors?: ReadonlyArray<string | null> | null): boolean {
  if (!errors?.length) return false;
  return errors.some((e) => {
    const msg = e?.toLowerCase() ?? '';
    return msg.includes('not authenticated') || msg.includes('expired token');
  });
}

export function buildStaticRouteCommands(input: CreateStaticRouteInput): Array<{
  op: 'set';
  path: string[];
}> {
  const normalizedPrefix = normalizeRoutePrefix(input.prefix, input.family);
  const routeLeaf = input.family === 'inet6' ? 'route6' : 'route';
  const basePath = input.vrfName
    ? ['vrf', 'name', input.vrfName, 'protocols', 'static', routeLeaf, normalizedPrefix]
    : [
        'protocols',
        'static',
        ...(input.tableId > 0 ? ['table', String(input.tableId)] : []),
        routeLeaf,
        normalizedPrefix,
      ];

  const dist =
    input.distance !== undefined && Number.isFinite(input.distance) && input.distance > 0
      ? String(Math.round(input.distance))
      : undefined;

  if (input.gatewayType === 'blackhole') {
    return [
      {
        op: 'set',
        path: dist ? [...basePath, 'blackhole', 'distance', dist] : [...basePath, 'blackhole'],
      },
    ];
  }

  const leaf = input.gatewayType === 'interface' ? 'interface' : 'next-hop';
  const gwPath = [...basePath, leaf, input.gateway.trim()];
  return [{ op: 'set', path: dist ? [...gwPath, 'distance', dist] : gwPath }];
}

export function buildRoutingTableCommands(input: CreateRoutingTableInput): Array<{
  op: 'set';
  path: string[];
}> {
  return [
    {
      op: 'set',
      path: ['protocols', 'static', 'table', String(input.tableId), 'description', input.name.trim()],
    },
  ];
}

export function buildCreateVrfCommands(input: CreateVrfInput): Array<{
  op: 'set';
  path: string[];
}> {
  const vrfName = input.name.trim();
  const cmds: Array<{ op: 'set'; path: string[] }> = [
    {
      op: 'set',
      path: ['vrf', 'name', vrfName, 'table', String(input.tableId)],
    },
  ];
  for (const iface of input.interfaces) {
    if (iface.name && iface.configType) {
      cmds.push({
        op: 'set',
        path: ['interfaces', iface.configType, iface.name, 'vrf', vrfName],
      });
    }
  }
  return cmds;
}

export function buildDeleteVrfCommands(
  name: string,
  boundInterfaces: Array<{ name: string; configType?: string }>,
): Array<{ op: 'delete'; path: string[] }> {
  const cmds: Array<{ op: 'delete'; path: string[] }> = [];
  for (const iface of boundInterfaces) {
    if (iface.name && iface.configType) {
      cmds.push({
        op: 'delete',
        path: ['interfaces', iface.configType, iface.name, 'vrf'],
      });
    }
  }
  cmds.push({ op: 'delete', path: ['vrf', 'name', name] });
  return cmds;
}

export function buildToggleVrfCommands(
  name: string,
  disabled: boolean,
): Array<{ op: 'set' | 'delete'; path: string[] }> {
  return [{ op: disabled ? 'set' : 'delete', path: ['vrf', 'name', name, 'disable'] }];
}

export function buildToggleInterfaceCommands(
  ifName: string,
  configType: string,
  disabled: boolean,
): Array<{ op: 'set' | 'delete'; path: string[] }> {
  return [
    { op: disabled ? 'set' : 'delete', path: ['interfaces', configType, ifName, 'disable'] },
  ];
}

function formatGraphqlError(raw: string): string {
  const match = raw.match(/^[A-Za-z_]\w*\((['"])([\s\S]*)\1\)$/);
  return match ? match[2].replace(/\\n/g, '\n') : raw;
}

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

  async execute<TResult, TVariables>(
    document: TypedDocumentString<TResult, TVariables>,
    ...[variables]: TVariables extends Record<string, never> ? [] : [TVariables]
  ): Promise<TResult> {
    const res = await fetch(`${this.baseUrl}/graphql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this.authToken ? { Authorization: `Bearer ${this.authToken}` } : {}),
      },
      body: JSON.stringify({
        query: document.toString(),
        variables,
      }),
    });

    if (!res.ok) {
      const errJson = (await res.json().catch(() => null)) as
        | { errors?: Array<{ message?: string }> }
        | null;
      const gqlMsg = errJson?.errors?.find((e) => e?.message)?.message;
      if (gqlMsg) {
        throw new Error(gqlMsg);
      }
      throw new Error(`VyOS API request failed (${res.status} ${res.statusText})`);
    }
    const json = (await res.json()) as { data?: TResult; errors?: Array<{ message?: string }> };
    if (json.errors?.length) {
      throw new Error(json.errors[0]?.message || 'GraphQL request error');
    }
    if (!json.data) {
      throw new Error('Empty response from VyOS GraphQL API');
    }
    return json.data;
  }

  async configureCommands(
    commands: Array<{ op: 'set' | 'delete'; path: string[]; value?: string }>,
    options?: { save?: boolean },
  ): Promise<void> {
    const cliLines = commands.map((c) => `${c.op} ${c.path.join(' ')}`);

    if (this.useMock) {
      await new Promise((resolve) => setTimeout(resolve, 200));
      return;
    }

    let data;
    try {
      data = await this.execute(ConfigureCommandsDocument, {
        commands,
        save: options?.save ?? true,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (
        msg.includes('Cannot query field "Configure"') ||
        msg.includes("Cannot query field 'Configure'")
      ) {
        throw new WriteApiUnavailableError(cliLines);
      }
      throw err;
    }

    const errs = data.Configure?.errors;
    if (isAuthExpired(errs)) {
      throw new AuthExpiredError();
    }

    if (!data.Configure?.success) {
      const firstErr = errs?.find((e): e is string => Boolean(e));
      throw new Error(firstErr ? formatGraphqlError(firstErr) : 'Failed to apply configuration');
    }
  }

  async createStaticRoute(input: CreateStaticRouteInput): Promise<void> {
    await this.configureCommands(buildStaticRouteCommands(input));
  }

  async createRoutingTable(input: CreateRoutingTableInput): Promise<void> {
    await this.configureCommands(buildRoutingTableCommands(input));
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

    const data = await this.execute(AuthTokenDocument, { username, password });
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

    const payload = await this.execute(DashboardOverviewDocument);
    if (isAuthExpired(payload.SystemStatus?.errors)) {
      throw new AuthExpiredError();
    }

    return mapVyosDashboard(payload as unknown as VyosDashboardGraphqlPayload);
  }

  async getRoutes(
    family: FamilyRoute,
    options?: { table?: number; vrf?: string },
  ): Promise<RouteEntry[]> {
    const data = await this.execute(RoutesListDocument, {
      family,
      ...(options?.table && options.table > 0 ? { table: options.table } : {}),
      ...(options?.vrf && options.vrf !== 'default' ? { vrf: options.vrf } : {}),
    });

    const errs = data.ShowRoute?.errors;
    if (isAuthExpired(errs)) {
      throw new AuthExpiredError();
    }

    if (!data.ShowRoute?.success) {
      if (
        options?.table &&
        options.table > 0 &&
        errs?.some((e) => {
          const msg = e ?? '';
          return msg.includes('JSONDecodeError') || msg.includes('Expecting value');
        })
      ) {
        return [];
      }
      throw new Error(errs?.find((e): e is string => Boolean(e)) || 'Failed to load routes');
    }

    return mapRoutesTable(data.ShowRoute.data?.result as VyosRawRouteEntry[] | undefined);
  }

  async getRoutingTables(): Promise<RoutingTableInfo[]> {
    if (this.useMock) {
      return [{ id: 0, name: 'Default', isDefault: true }];
    }
    const [staticRes, vrfRes] = await Promise.all([
      this.execute(RoutingTablesConfigDocument),
      this.execute(VrfConfigDocument),
    ]);
    if (
      isAuthExpired(staticRes.ShowConfig?.errors) ||
      isAuthExpired(vrfRes.ShowConfig?.errors)
    ) {
      throw new AuthExpiredError();
    }
    const staticRaw = staticRes.ShowConfig?.success
      ? (staticRes.ShowConfig.data?.result as string | undefined)
      : undefined;
    const vrfRaw = vrfRes.ShowConfig?.success
      ? (vrfRes.ShowConfig.data?.result as string | undefined)
      : undefined;
    return mergeRoutingTables(staticRaw, vrfRaw);
  }

  async getInterfaceNames(): Promise<string[]> {
    if (this.useMock) {
      return ['eth0', 'eth1', 'lo'];
    }
    const data = await this.execute(InterfacesConfigDocument);
    if (!data.ShowConfig?.success) {
      return [];
    }
    return parseInterfaceNamesConfig(data.ShowConfig.data?.result as string | undefined);
  }

  async getVrfs(): Promise<VrfSummary[]> {
    const data = await this.execute(VrfConfigDocument);
    if (!data.ShowConfig?.success) {
      return [];
    }
    return parseVrfConfig(data.ShowConfig.data?.result as string | undefined);
  }

  async getVrfOverview(): Promise<VrfOverviewData> {
    if (this.useMock) {
      return {
        vrfs: [],
        interfaces: [],
        routingTables: [{ id: 0, name: 'Default', isDefault: true }],
      };
    }
    const payload = await this.execute(VrfOverviewDocument);
    if (
      isAuthExpired(payload.vrfCfg?.errors) ||
      isAuthExpired(payload.ShowVrf?.errors) ||
      isAuthExpired(payload.ShowSummaryInterfaces?.errors)
    ) {
      throw new AuthExpiredError();
    }
    return mapVrfOverview(payload as unknown as VrfOverviewGraphqlPayload);
  }

  async getInterfaceDetail(
    ifName: string,
    configType?: string,
    vrfName?: string | null,
  ): Promise<InterfaceDetailInfo> {
    const data = await this.execute(InterfaceDetailDocument, { name: ifName });
    const errs = data.ShowInterfaces?.errors;
    if (isAuthExpired(errs)) {
      throw new AuthExpiredError();
    }
    if (!data.ShowInterfaces?.success) {
      throw new Error(
        errs?.find((e): e is string => Boolean(e)) || 'Failed to load interface details',
      );
    }
    return mapInterfaceDetail(data.ShowInterfaces.data?.result, ifName, configType, vrfName);
  }

  async getInterfacesOverview(): Promise<InterfacesOverviewData> {
    if (this.useMock) {
      return { interfaces: [], edges: [] };
    }
    const payload = await this.execute(InterfacesOverviewDocument);
    if (
      isAuthExpired(payload.ShowInterfaces?.errors) ||
      isAuthExpired(payload.ifCfg?.errors) ||
      isAuthExpired(payload.vrfCfg?.errors)
    ) {
      throw new AuthExpiredError();
    }
    return mapInterfacesOverview(payload as unknown as InterfacesOverviewGraphqlPayload);
  }

  async createVrf(input: CreateVrfInput): Promise<void> {
    await this.configureCommands(buildCreateVrfCommands(input));
  }

  async deleteVrf(
    name: string,
    boundInterfaces: Array<{ name: string; configType?: string }>,
  ): Promise<void> {
    await this.configureCommands(buildDeleteVrfCommands(name, boundInterfaces));
  }

  async setVrfDisabled(name: string, disabled: boolean): Promise<void> {
    await this.configureCommands(buildToggleVrfCommands(name, disabled));
  }

  async setInterfaceDisabled(
    ifName: string,
    configType: string,
    disabled: boolean,
  ): Promise<void> {
    await this.configureCommands(buildToggleInterfaceCommands(ifName, configType, disabled));
  }
}

export const vyosApi = new VyosApiClient();

import {
  ConfigureCommandsDocument,
  type TypedDocumentString,
} from '@/graphql/generated/graphql';
import {
  AuthExpiredError,
  WriteApiUnavailableError,
  formatGraphqlError,
  isAuthExpired,
} from './errors';

export interface VyosApiEnvelope<T = unknown> {
  success: boolean;
  data: T | null;
  error: string | null;
}

export interface VyosConfigCommand {
  op: 'set' | 'delete';
  path: string[];
  value?: string;
}

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const API_PREFIX = (import.meta.env.VITE_API_BASE || '').replace(/\/+$/, '');

export class VyosHttpClient {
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

  setToken(token: string | null): void {
    this.authToken = token;
  }

  async getJson<T>(path: string): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
      throw new Error(`VyOS ${path} request failed (${res.status})`);
    }

    // VyOS REST endpoints like /info may return Content-Type: text/html; parse raw text safely
    const raw = await res.text();
    const parsed = JSON.parse(raw) as VyosApiEnvelope<T>;
    if (!parsed.success || !parsed.data) {
      throw new Error(parsed.error || `Failed to read ${path}`);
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

    const json = (await res.json()) as {
      data?: TResult;
      errors?: Array<{ message?: string }>;
    };
    if (json.errors?.length) {
      throw new Error(json.errors[0]?.message || 'GraphQL request error');
    }
    if (!json.data) {
      throw new Error('Empty response from VyOS GraphQL API');
    }
    return json.data;
  }

  async configureCommands(
    commands: VyosConfigCommand[],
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
      throw new Error(
        firstErr ? formatGraphqlError(firstErr) : 'Failed to apply configuration',
      );
    }
  }
}

export const vyosHttp = new VyosHttpClient();

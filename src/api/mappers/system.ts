import type { NtpServerEntry, SystemSettingsData } from '../types';
import type { VyosGraphqlEnvelope } from './shared';

export interface SystemSettingsGraphqlPayload {
  sysCfg?: VyosGraphqlEnvelope<string>;
  ntpCfg?: VyosGraphqlEnvelope<string>;
  dateShow?: VyosGraphqlEnvelope<string>;
  ntpSources?: VyosGraphqlEnvelope<string>;
}

function unquote(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function extractBlock(text: string, blockName: string): string {
  const re = new RegExp(`(?:^|\\n)\\s*${blockName}\\s*\\{`);
  const match = re.exec(text);
  if (!match) return '';
  let depth = 0;
  let start = -1;
  for (let i = match.index + match[0].length - 1; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '{') {
      depth += 1;
      if (start === -1) start = i + 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return text.slice(start, i);
      }
    }
  }
  return '';
}

function parseNtpConfigServers(rawConfig?: string): Array<{ server: string; pool: boolean }> {
  if (!rawConfig) return [];
  const servers: Array<{ server: string; pool: boolean }> = [];
  const re = /(?:^|\n)\s*server\s+([^\s{]+)\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(rawConfig)) !== null) {
    const host = unquote(match[1]);
    let depth = 0;
    let bodyStart = -1;
    let bodyEnd = match.index + match[0].length;
    for (let i = match.index + match[0].length - 1; i < rawConfig.length; i += 1) {
      const ch = rawConfig[i];
      if (ch === '{') {
        depth += 1;
        if (bodyStart === -1) bodyStart = i + 1;
      } else if (ch === '}') {
        depth -= 1;
        if (depth === 0) {
          bodyEnd = i;
          break;
        }
      }
    }
    const body = bodyStart >= 0 ? rawConfig.slice(bodyStart, bodyEnd) : '';
    const isPool = /(?:^|\n)\s*pool\b/.test(body);
    if (host) {
      servers.push({ server: host, pool: isPool });
    }
  }
  return servers;
}

function parseNtpSources(
  rawSources?: string,
): Map<string, { refId: string; poll: string }> {
  const map = new Map<string, { refId: string; poll: string }>();
  if (!rawSources) return map;
  const lines = rawSources.split(/\r?\n/);
  let pastHeader = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('sudo:')) continue;
    if (trimmed.startsWith('===')) {
      pastHeader = true;
      continue;
    }
    if (!pastHeader) continue;
    // chronyc sources line: MS Name/IP address  Stratum Poll Reach LastRx Last sample
    const parts = trimmed.split(/\s+/);
    if (parts.length < 4) continue;
    // MS can be 2 chars like "^*" or separate token
    const offset = parts[0].length <= 2 && /^[#^=][*+\-x~?]?$/.test(parts[0]) ? 1 : 0;
    const host = parts[offset];
    const stratum = parts[offset + 1];
    const rawPoll = parts[offset + 2];
    if (!host || !rawPoll) continue;
    const pollNum = Number(rawPoll);
    const poll =
      Number.isFinite(pollNum) && pollNum >= 0 && pollNum <= 16
        ? String(2 ** pollNum)
        : rawPoll;
    const refId = stratum === '0' ? '.POOL.' : `S${stratum}`;
    map.set(host, { refId, poll });
  }
  return map;
}

function parseRouterDateIso(rawDate?: string): string | null {
  if (!rawDate) return null;
  const lines = rawDate
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('sudo:'));
  const dateLine = lines[lines.length - 1];
  if (!dateLine) return null;
  const parsed = Date.parse(dateLine);
  if (!Number.isFinite(parsed)) return null;
  return new Date(parsed).toISOString();
}

export function mapSystemSettings(payload: SystemSettingsGraphqlPayload): SystemSettingsData {
  const sysRaw = payload.sysCfg?.success ? payload.sysCfg.data?.result ?? '' : '';
  const ntpRaw = payload.ntpCfg?.success ? payload.ntpCfg.data?.result ?? '' : '';
  const dateRaw = payload.dateShow?.success ? payload.dateShow.data?.result ?? '' : '';
  const ntpSourcesRaw = payload.ntpSources?.success
    ? payload.ntpSources.data?.result ?? ''
    : '';

  const hostnameMatch = sysRaw.match(/(?:^|\n)\s*host-name\s+([^\n]+)/);
  const domainMatch = sysRaw.match(/(?:^|\n)\s*domain-name\s+([^\n]+)/);
  const tzMatch = sysRaw.match(/(?:^|\n)\s*time-zone\s+([^\n]+)/);

  const cmBlock = extractBlock(sysRaw, 'config-management');
  const revMatch = cmBlock.match(/(?:^|\n)\s*commit-revisions\s+(\d+)/);
  const versioningEnabled = Boolean(revMatch);
  const commitRevisions = revMatch ? Number(revMatch[1]) : 100;

  const optionBlock = extractBlock(sysRaw, 'option');
  const rebootOnPanic = /(?:^|\n)\s*reboot-on-panic\b/.test(optionBlock);
  const autoResizeRoot = /(?:^|\n)\s*root-partition-auto-resize\b/.test(optionBlock);

  const cfgServers = parseNtpConfigServers(ntpRaw);
  const liveSources = parseNtpSources(ntpSourcesRaw);

  const ntpServers: NtpServerEntry[] = cfgServers.map((entry) => {
    const live = liveSources.get(entry.server);
    return {
      server: entry.server,
      pool: entry.pool,
      refId: live?.refId ?? (entry.pool ? '.POOL.' : '—'),
      poll: live?.poll ?? '—',
    };
  });

  return {
    hostname: hostnameMatch ? unquote(hostnameMatch[1]) : '',
    domainName: domainMatch ? unquote(domainMatch[1]) : '',
    timeZone: tzMatch ? unquote(tzMatch[1]) : 'UTC',
    routerDateIso: parseRouterDateIso(dateRaw),
    ntpEnabled: cfgServers.length > 0 || Boolean(ntpRaw.trim()),
    ntpServers,
    versioningEnabled,
    commitRevisions,
    rebootOnPanic,
    autoResizeRoot,
  };
}

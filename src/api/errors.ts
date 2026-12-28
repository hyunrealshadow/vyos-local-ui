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

export function isAuthExpired(errors?: ReadonlyArray<string | null> | null): boolean {
  if (!errors?.length) return false;
  return errors.some((e) => {
    const msg = e?.toLowerCase() ?? '';
    return msg.includes('not authenticated') || msg.includes('expired token');
  });
}

export function assertNotAuthExpired(
  ...errorLists: Array<ReadonlyArray<string | null> | null | undefined>
): void {
  if (errorLists.some((list) => isAuthExpired(list))) {
    throw new AuthExpiredError();
  }
}

export function formatGraphqlError(raw: string): string {
  const match = raw.match(/^[A-Za-z_]\w*\((['"])([\s\S]*)\1\)$/);
  return match ? match[2].replace(/\\n/g, '\n') : raw;
}

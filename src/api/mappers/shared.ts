export interface VyosGraphqlEnvelope<T = unknown> {
  success?: boolean | null;
  errors?: ReadonlyArray<string | null> | null;
  data?: {
    result?: T | null;
  } | null;
}

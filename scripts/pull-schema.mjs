import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const VYOS_URL = (process.env.VYOS_URL || 'https://127.0.0.1:8443').replace(/\/+$/, '');
const VYOS_USER = process.env.VYOS_USER || 'vyos';
const VYOS_PASS = process.env.VYOS_PASS || 'vyos';
const OUT_PATH = resolve(process.cwd(), 'schema/vyos.schema.json');

const INTROSPECTION_QUERY = `
query IntrospectionQuery {
  __schema {
    queryType { name }
    mutationType { name }
    subscriptionType { name }
    types { ...FullType }
    directives { name description locations args { ...InputValue } }
  }
}
fragment FullType on __Type {
  kind name description
  fields(includeDeprecated: true) {
    name description args { ...InputValue } type { ...TypeRef } isDeprecated deprecationReason
  }
  inputFields { ...InputValue }
  interfaces { ...TypeRef }
  enumValues(includeDeprecated: true) { name description isDeprecated deprecationReason }
  possibleTypes { ...TypeRef }
}
fragment InputValue on __InputValue {
  name description type { ...TypeRef } defaultValue
}
fragment TypeRef on __Type {
  kind name ofType {
    kind name ofType {
      kind name ofType {
        kind name ofType {
          kind name ofType {
            kind name ofType {
              kind name ofType {
                kind name
              }
            }
          }
        }
      }
    }
  }
}
`;

async function gql(query, variables, token) {
  const res = await fetch(`${VYOS_URL}/graphql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
  return res.json();
}

const authRes = await gql(
  `mutation Auth($u: String!, $p: String!) { AuthToken(data: { username: $u, password: $p }) { data { result } } }`,
  { u: VYOS_USER, p: VYOS_PASS },
);
const token = authRes?.data?.AuthToken?.data?.result?.token;
if (!token) throw new Error('Failed to obtain VyOS auth token');

const schemaRes = await gql(INTROSPECTION_QUERY, undefined, token);
if (!schemaRes?.data?.__schema) throw new Error('Invalid introspection response');

await mkdir(dirname(OUT_PATH), { recursive: true });
await writeFile(OUT_PATH, `${JSON.stringify(schemaRes.data, null, 2)}\n`, 'utf-8');
console.log(`Saved ${schemaRes.data.__schema.types.length} types to ${OUT_PATH}`);

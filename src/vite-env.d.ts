/// <reference types="vite/client" />

declare module '@graphql-typed-document-node/core' {
  export interface DocumentTypeDecoration<TResult, TVariables> {
    __apiType?: (variables: TVariables) => TResult;
  }
}

/** @type {import('@graphql-codegen/cli').CodegenConfig} */
const config = {
  schema: './schema/vyos.schema.json',
  documents: ['src/graphql/operations/**/*.graphql'],
  ignoreNoDocuments: false,
  generates: {
    './src/graphql/generated/': {
      preset: 'client',
      presetConfig: {
        fragmentMasking: false,
      },
      config: {
        documentMode: 'string',
        useTypeImports: true,
        enumsAsTypes: true,
        scalars: {
          Generic: 'unknown',
        },
      },
    },
  },
};

export default config;

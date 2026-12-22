import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

const tsconfigProjects = ['./tsconfig.client.json', './tsconfig.server.json'];
const layerMessage = (layer) =>
  `Importing from '${layer}' is not allowed by the architecture rules in AGENTS.md.`;

const nodeGlobals = { console: 'readonly', process: 'readonly', setTimeout: 'readonly' };

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'coverage/**',
      'node_modules/**',
      '.npm-cache/**',
      'src/client/app/routeTree.gen.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    files: ['**/*.{js,cjs,mjs}'],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    files: ['**/*.{js,cjs,mjs}'],
    languageOptions: {
      sourceType: 'module',
      globals: nodeGlobals,
      parserOptions: {
        ecmaFeatures: { impliedStrict: true },
      },
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: {
        project: tsconfigProjects,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', caughtErrors: 'all' },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/ban-ts-comment': ['error', { 'ts-ignore': true, 'ts-nocheck': true }],
      '@typescript-eslint/no-confusing-void-expression': 'error',
      '@typescript-eslint/no-unnecessary-type-assertion': 'error',
      'max-lines': ['error', { max: 500, skipBlankLines: false, skipComments: false }],
    },
  },
  {
    files: ['src/server/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['..**', '**/shared/**'],
              message: layerMessage('outside server/domain'),
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/server/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/infrastructure/**', '**/interface/**'],
              message: layerMessage('server/infrastructure or server/interface'),
            },
            {
              group: ['**/client/**'],
              message: layerMessage('client layer'),
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/server/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/client/**'],
              message: layerMessage('client layer'),
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/server/infrastructure/**/*.ts'],
    rules: {
      // node:sqlite has a synchronous API; the repository implementations keep
      // the async port signatures promised to the application layer.
      '@typescript-eslint/require-await': 'off',
    },
  },
  {
    files: ['src/client/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/server/**'],
              message: layerMessage('server layer'),
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/client/routes/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/shared/ui/**', '**/shared/lib/**'],
              message: 'Routes must render pages from client/features, not UI/lib primitives directly.',
            },
          ],
        },
      ],
    },
  },
);

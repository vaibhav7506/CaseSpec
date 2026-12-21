import js from '@eslint/js';
import prettierConfig from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

const FEATURE_NAMES = ['intake', 'queue', 'dossier', 'studio'];

const deepFeatureImportPatterns = [
  {
    group: ['@features/*/**'],
    message: 'Import from the feature public barrel (@features/<name>) only.',
  },
];

const styledComponentsRestriction = {
  paths: [
    {
      name: 'styled-components',
      message:
        'styled-components is restricted to SlaHealthBar.tsx and SplitPaneResizer.tsx (see AGENTS.md State Ownership Matrix).',
    },
  ],
};

const crossFeatureOverrides = FEATURE_NAMES.map((feature) => {
  const otherFeatures = FEATURE_NAMES.filter((name) => name !== feature);
  return {
    files: [`src/features/${feature}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: styledComponentsRestriction.paths,
          patterns: [
            ...deepFeatureImportPatterns,
            ...otherFeatures.map((other) => ({
              group: [`../**/${other}`, `../**/${other}/**`, `**/${other}/**`],
              message: `Cross-feature imports must go through @features/${other}, not relative paths.`,
            })),
          ],
        },
      ],
    },
  };
});

export default tseslint.config(
  {
    ignores: ['dist/**', 'coverage/**', 'node_modules/**', 'public/mockServiceWorker.js'],
  },
  js.configs.recommended,
  {
    files: ['**/*.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        module: 'readonly',
        require: 'readonly',
        exports: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        process: 'readonly',
      },
    },
  },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      'no-restricted-imports': [
        'error',
        {
          paths: styledComponentsRestriction.paths,
          patterns: deepFeatureImportPatterns,
        },
      ],
    },
  },
  ...crossFeatureOverrides,
  {
    files: [
      'src/features/queue/components/SlaHealthBar.tsx',
      'src/features/studio/components/SplitPaneResizer.tsx',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: deepFeatureImportPatterns,
        },
      ],
    },
  },
  prettierConfig,
);

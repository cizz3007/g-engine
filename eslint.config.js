import js from '@eslint/js';
import typescript from '@typescript-eslint/eslint-plugin';
import typescriptParser from '@typescript-eslint/parser';
import importPlugin from 'eslint-plugin-import';

export default [
  js.configs.recommended,
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        project: './tsconfig.json',
      },
    },
    plugins: {
      '@typescript-eslint': typescript,
      import: importPlugin,
    },
    rules: {
      ...typescript.configs.recommended.rules,
      // Import 순서 규칙
      'import/order': [
        'error',
        {
          groups: [
            'builtin', // Node.js 내장 모듈
            'external', // 외부 라이브러리
            'internal', // 내부 모듈
            'parent', // 상위 디렉토리
            'sibling', // 같은 디렉토리
            'index', // index 파일
            'object', // 객체 import
            'type', // 타입 import
          ],
          'newlines-between': 'always',
          alphabetize: {
            order: 'asc',
            caseInsensitive: true,
          },
          pathGroups: [
            {
              pattern: '*.{css,scss,sass,less,styl}',
              group: 'object',
              patternOptions: { matchBase: true },
            },
            {
              pattern: '*.{svg,png,jpg,jpeg,gif,webp}',
              group: 'object',
              patternOptions: { matchBase: true },
            },
          ],
          pathGroupsExcludedImportTypes: ['builtin'],
        },
      ],
      // 중복 import 방지
      'import/no-duplicates': 'error',
      // 사용하지 않는 import 제거
      'import/no-unused-modules': 'error',
      // 절대 경로 import 선호
      'import/no-relative-parent-imports': 'error',
      // TypeScript 관련 규칙
      '@typescript-eslint/no-unused-vars': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/no-inferrable-types': 'off',
      '@typescript-eslint/no-unsafe-function-type': 'off',
      '@typescript-eslint/no-require-imports': 'off',
      // 일반 규칙
      'prefer-const': 'error',
      'no-var': 'error',
      'no-console': 'off',
      'no-undef': 'off',
    },
  },
  {
    ignores: [
      'dist/',
      '*.config.js',
      'tsconfig.json',
      'node_modules/',
      '*.js',
      'electron/',
    ],
  },
];

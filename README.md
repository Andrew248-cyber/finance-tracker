# Finance Tracker

A personal finance app for iOS and Android built with React Native, Expo (SDK 58), TypeScript and Expo Router. It tracks income and expenses, monthly budgets per category, and reports. All data stays on the device (AsyncStorage).

## Run it

```bash
npm install
npx expo start            # scan the QR code with Expo Go
npx expo start --tunnel   # if your phone can't reach your PC over Wi-Fi
```

## Scripts

| Command | What it does |
|---|---|
| `npm test` | Run all Jest tests |
| `npm run test:watch` | Re-run tests as files change |
| `npm run typecheck` | `tsc --noEmit` (strict, plus unused-code checks) |
| `npm run lint` | ESLint with Expo's config (includes React Hooks rules) |
| `npx expo-doctor` | Check dependency versions and config |

Before committing: `npm run typecheck && npm run lint && npm test`.

## CI and auto-push

- **Auto-push:** after each commit on `master`, `.githooks/post-commit` pushes to GitHub. This is a per-computer setting; turn it on with `git config core.hooksPath .githooks`.
- **CI:** every push runs `.github/workflows/ci.yml` on GitHub (install, typecheck, lint, tests, Android bundle). Results are in the repo's **Actions** tab, and GitHub emails you if a run fails.

## Architecture

Data flows one way. Each layer only talks to the one below it.

```
app/ (screens)  →  src/hooks  →  src/context (Context + useReducer)  →  src/storage  →  AsyncStorage
                        ↘ src/services, src/validation (pure functions, no React) ↙
```

- **Screens** (`app/`) render data and handle taps. They never import AsyncStorage or do money math.
- **Hooks** (`src/hooks/`) are the screens' API: `useTransactions().add(values)`, `useBudgets()`, `useReports(range)`. They glue validation, services and state together.
- **Services and validation** are pure TypeScript: same input, same output, no clock, no storage. This is where the tests focus.
- **Context** holds app state in a reducer. Changes appear in the UI immediately and are saved in the background (one save at a time). A failed save is rolled back.
- **Storage** (`src/storage/repository.ts`) is the only code that knows AsyncStorage exists. Data is versioned and validated on load.

## Folder map

```
app/                     Expo Router routes (file = screen)
  (tabs)/                Dashboard, Transactions, Budgets, Reports
  transaction/           new.tsx, [id].tsx   (modals)
  budget/[categoryId].tsx                    (modal)
src/
  types/                 Domain types, Result<T, E>
  constants/             Categories, storage keys
  theme/                 Colors, spacing, typography
  utils/                 money, date, id
  validation/            Form input -> validated data or field errors
  services/              transactions, summary, budgets, reports
  storage/               repository, schema guards, migrations
  context/               reducers, persistence, FinanceProvider
  hooks/                 useFinance, useTransactions, useDashboard, useBudgets, useReports
  components/ui/         Reusable building blocks (Button, Card, TextField, ...)
  components/*/          Feature components (transactions, dashboard, budgets, charts, reports)
```

> ⚠️ Never create a `src/app/` folder. Expo Router would silently use it instead of `app/`.

## Rules to keep

1. **Money is integer cents.** `$12.34` is stored as `1234`. Parse with `parseAmountToCents`, display with `formatCents`. Never do `parseFloat(x) * 100`.
2. **Dates are `"YYYY-MM-DD"` strings**, and months are `"YYYY-MM"`. They have no timezone, so they can't shift, and they sort as plain strings.
3. **Pure functions take time as a parameter** (`today`, `month`). Only hooks read the clock.
4. **Validate at the edges.** User input goes through `src/validation/`. Data loaded from storage goes through `src/storage/schema.ts`.
5. **Install packages with `npx expo install`** so versions match the SDK. On Windows, dev dependencies may land in `dependencies`; move them by hand.
6. **Changing the stored data shape?** Bump `SCHEMA_VERSION` and add a step in `src/storage/migrations.ts`.

## Accessibility

- Every text/background color pair meets WCAG AA (4.5:1). This was checked with a contrast script in Phase 7.
- Text scales with the system font size, capped at 1.6×.
- Touch targets are at least 44–48pt.
- Charts have screen-reader labels, and the Reports tab has a monthly table with the same numbers as text.

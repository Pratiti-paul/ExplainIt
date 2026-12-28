# ExplainIt

A collaborative learning and knowledge-sharing platform.

> Don't just learn it. Explain it.

## Tech Stack

- [Next.js](https://nextjs.org/) (App Router)
- [React](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/) (strict mode)
- [Tailwind CSS](https://tailwindcss.com/)
- [ESLint](https://eslint.org/)
- npm

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy environment variables template (optional for initial setup):

   ```bash
   cp .env.example .env.local
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build the production bundle |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint checks |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |

## Project Structure

```text
explainit/
├── public/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── globals.css
│   │   └── favicon.ico
│   ├── components/
│   │   ├── common/
│   │   ├── layout/
│   │   └── ui/
│   ├── features/
│   │   ├── auth/
│   │   ├── questions/
│   │   ├── communities/
│   │   ├── ai-help/
│   │   ├── debug-together/
│   │   ├── thinktank/
│   │   └── profile/
│   ├── hooks/
│   ├── lib/
│   ├── types/
│   └── config/
│       └── site.ts
├── .env.example
├── .gitignore
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tsconfig.json
└── README.md
```

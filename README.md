# FinTrack

Personal finance and expense management (MERN, TypeScript).

## Prerequisites

Node 24 LTS, pnpm, Docker Desktop, Git.

## Quick start

    git clone <repo-url>
    cd fintrack
    pnpm install
    copy apps\api\.env.example apps\api\.env
    docker compose up -d mongo
    pnpm dev

Web: http://localhost:5173 API: http://localhost:4000/api/v1/health

## Useful commands

`pnpm lint` | `pnpm typecheck` | `pnpm test` | `pnpm build` | `pnpm format`

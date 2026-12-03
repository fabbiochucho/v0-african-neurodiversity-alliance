# African Neurodiversity Alliance

*Automatically synced with your [v0.app](https://v0.app) deployments*

[![Deployed on Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-black?style=for-the-badge&logo=vercel)](https://vercel.com/abiolaoshunniyi-1482s-projects/v0-african-neurodiversity-alliance)
[![Built with v0](https://img.shields.io/badge/Built%20with-v0.app-black?style=for-the-badge)](https://v0.app/chat/projects/PIZX8MIpehT)

## Overview

This repository will stay in sync with your deployed chats on [v0.app](https://v0.app).
Any changes you make to your deployed app will be automatically pushed to this repository from [v0.app](https://v0.app).

## Deployment

Your project is live at:

**[https://vercel.com/abiolaoshunniyi-1482s-projects/v0-african-neurodiversity-alliance](https://vercel.com/abiolaoshunniyi-1482s-projects/v0-african-neurodiversity-alliance)**

## Build your app

Continue building your app on:

**[https://v0.app/chat/projects/PIZX8MIpehT](https://v0.app/chat/projects/PIZX8MIpehT)**

## How It Works

1. Create and modify your project using [v0.app](https://v0.app)
2. Deploy your chats from the v0 interface
3. Changes are automatically pushed to this repository
4. Vercel deploys the latest version from this repository

## Database changes

The database is built from the numbered SQL files in `scripts/`. To bring a database up to date (needs `psql`):

```bash
scripts/apply.sh "$DATABASE_URL"
```

It applies only the files that database has not recorded yet, in order, and records each one in `public.schema_migrations`. The first time you run it against a database where earlier files were applied by hand, tell it which number you got to, so it records those without running them again:

```bash
BASELINE=064 scripts/apply.sh "$DATABASE_URL"
```

CI builds its test database with the same script, then runs the checks in `tests/db/`.

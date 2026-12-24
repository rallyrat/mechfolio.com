# Contributing

`dev` is the working branch and `main` is what runs on mechfolio.com.

1. Push your change to `dev`. When the tests pass, it goes to the staging site.
2. Check it there, on a phone and on a desktop.
3. Open a pull request from `dev` into `main`. Both test jobs must pass.
4. Merge with a merge commit. The live site updates by itself.

Before you push:

```bash
cd apps/api && vendor/bin/pint --dirty && php artisan test
cd apps/client && npx tsc --noEmit
```

- Add or update a test when you change how the API behaves.
- Follow [DESIGN.md](DESIGN.md) for anything visible. Components use theme tokens, not raw colours.
- Say in the pull request when a change includes a migration: live needs an extra step for those. See [Deployment](docs/DEPLOYMENT.md).
- Never commit `.env` files, keys, or real client data. This repository is public.

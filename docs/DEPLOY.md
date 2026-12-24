<p align="center"><img src="images/cover-deploy.webp" width="132" alt=""></p>

<h1 align="center">Deploy guide</h1>

<p align="center">
  Put Spin &amp; Eat online with Cloudflare Workers. The free plan is enough.<br>
  <a href="../README.md">← Back to README</a> &nbsp;·&nbsp; <a href="SETUP.md">Setup guide</a>
</p>

<br>

> [!NOTE]
> Do the [Firebase setup](SETUP.md#firebase-setup) first if you want a shared menu library. Without it the site still works, but everyone's menus stay on their own device.

<br>

## Steps

### 1. Import the repository

In the Cloudflare dashboard, go to **Workers & Pages → Create application → Import a repository** and pick your GitHub repo.

### 2. Fill in the build settings

| Setting | Value |
|---|---|
| Build command | `bun run build` |
| Deploy command | `npx wrangler deploy` |

### 3. Add the build variables

| Variable | Value |
|---|---|
| `VITE_FIREBASE_API_KEY` | Same as in your `.env.local` |
| `VITE_FIREBASE_AUTH_DOMAIN` | Same as in your `.env.local` |
| `VITE_FIREBASE_PROJECT_ID` | Same as in your `.env.local` |
| `VITE_FIREBASE_APP_ID` | Same as in your `.env.local` |
| `ADMIN_PATH` | Your secret admin path |

You can edit them later under **Settings → Build → Variables and secrets**. They are built into the site, so **rebuild after changing one**.

### 4. Deploy

Your site is now at:

```
https://spin-and-eat.<account-subdomain>.workers.dev
```

### 5. Let Google sign-in work there

In Firebase, go to **Authentication → Settings → Authorized domains** and add the address above **without** `https://`. Only the admin needs this, but sign-in fails without it.

### 6. Let Google find it (optional)

Replace `spin-and-eat.log1ri.workers.dev` with your address in `index.html`, `public/robots.txt` and `public/sitemap.xml`. Then add the site in [Google Search Console](https://search.google.com/search-console) as a **URL prefix**, verify it with the **HTML tag** (replace the `google-site-verification` line in `index.html` with yours), and submit `sitemap.xml`.

<br>

## After the first deploy

| To | Do this |
|---|---|
| **Update the site** | Push to `main`. It rebuilds and deploys by itself |
| **Undo a bad deploy** | **Deployments → ⋯ → Rollback** |
| **Preview another branch** | Turn on **Preview** under **Domains**. Without it, branches are built but get no URL |
| **Change the subdomain** | **Workers & Pages → Account details**. It is shared by every Worker on the account, and the old URL stops working at once |

<br>

## If something goes wrong

| You see | Fix |
|---|---|
| `error code: 1042` | Turn on the **Production** `workers.dev` toggle under **Domains** |
| `Infinite loop detected` (code 100324) | Delete `public/_redirects`. Workers rejects the rule `/* /index.html 200` |
| Google sign-in fails | Check step 5 |
| Pull request builds fail at `wrangler preview` | Keep `"previews": {}` in `wrangler.jsonc`. The live site is not affected |
| Search Console can't fetch the sitemap | Common right after submitting. Open `/sitemap.xml` yourself; if it loads, wait a few days |
| Changed a variable, nothing happened | Rebuild. Variables are only read at build time |

<br>

<details>
<summary><b>How it is hosted</b></summary>

<br>

The site is a Worker with static assets: there is no server code, only the `dist/` folder. Requests for static assets are free.

[`wrangler.jsonc`](../wrangler.jsonc) points at `dist` and sets `not_found_handling: "single-page-application"`, so any unknown path, such as the admin path, gets `index.html`. Locally, `bun run dev` and `bun run preview` have their own version of this from Vite.

</details>

<details>
<summary><b>Deploying from the command line</b></summary>

<br>

```bash
bun run build
bunx wrangler deploy
```

The variables come from `.env.local` at build time.

</details>

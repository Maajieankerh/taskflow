# TaskFlow

A to-do list app: sign up with email, create lists, manage tasks. Each person only sees their own.
Data and accounts are stored in Lovable Cloud.

## Host on Vercel

1. Connect this project to GitHub from Lovable, then in Vercel choose **Add New → Project** and import it.
2. Keep Vercel's default build settings and click **Deploy**. No environment variables are needed: the
   public database address and key are in `.env`. Do not override them with values from another database.
3. In Lovable, open **More → Users → Settings → Advanced** and add `https://YOUR-APP.vercel.app/**`
   under **Redirect URLs**, so confirmation emails bring people back to the Vercel site.

## Run locally

```bash
bun install
bun run dev
```

Personal site (Montague-style layout) built with **Next.js (React)**.

## Owner editing

- Click **Edit** in the left sidebar.
- Sign in with the credentials you set via environment variables (see `env.example`).
- Update sections, then **Save**.

### Important (Vercel deployments)

- **Do not rely on writing `data/site.json` in production** — Vercel’s filesystem is not persistent.
- This project supports:
  - **Persistent content** via **KV/Redis** (`KV_REST_API_URL`, `KV_REST_API_TOKEN`)
  - **Uploads** (resume/images) via **Vercel Blob** (`BLOB_READ_WRITE_TOKEN`)

## Getting Started

First, run the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Env setup

Copy `env.example` into your local env setup and fill in values (how you do this depends on your shell / tooling). For Vercel, set the same keys in **Project → Settings → Environment Variables**.

### Content

Default content lives in `data/site.json`.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

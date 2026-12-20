// The public address of the site, with no trailing slash.
// On Vercel you can later set SITE_URL (e.g. when you get a custom domain).
// Until then it falls back to your vercel.app address.
export const SITE_URL = (
  process.env.SITE_URL ?? "https://forme-ten-brown.vercel.app"
).replace(/\/$/, "");
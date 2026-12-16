// Runs before `npm run build`. On Vercel or Render, stop the build when the API origin
// is missing: the app would otherwise fall back to http://localhost:8000 and
// deploy "successfully" while every request fails.
if ((process.env.VERCEL || process.env.RENDER) && !process.env.VITE_API_URL?.trim()) {
  console.error(
    'VITE_API_URL is not set. Add it in the Vercel or Render settings (e.g. https://api.example.com, without /api/v1).',
  )
  process.exit(1)
}

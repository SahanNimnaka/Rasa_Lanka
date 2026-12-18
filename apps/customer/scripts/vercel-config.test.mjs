// @vitest-environment node
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  API_HOST_PLACEHOLDER,
  WAKE_URL_ENV,
  findProductionConfigErrors,
} from './check-production-env.mjs'

const configText = readFileSync(fileURLToPath(new URL('../vercel.json', import.meta.url)), 'utf8')
const config = JSON.parse(configText)

// The subset of Vercel's source syntax this file uses: "/:name*" and regex groups.
function toRegExp(source) {
  return new RegExp(`^${source.replace(/\/:\w+\*/g, '(?:/(.*))?')}$`)
}

// Vercel applies rewrites in order and stops at the first match.
function resolve(path) {
  for (const rule of config.rewrites) {
    const match = toRegExp(rule.source).exec(path)
    if (match) return rule.destination.replace(/:\w+\*/, match[1] ?? '')
  }
  return null
}

describe('vercel.json', () => {
  it('forwards API and Sanctum requests before the single-page-app fallback', () => {
    const api = `https://${API_HOST_PLACEHOLDER}`
    expect(resolve('/api/v1/recipes')).toBe(`${api}/api/v1/recipes`)
    expect(resolve('/api/v1/media/recipe_media/1/a.png')).toBe(`${api}/api/v1/media/recipe_media/1/a.png`)
    expect(resolve('/api/v1/auth/login')).toBe(`${api}/api/v1/auth/login`)
    expect(resolve('/sanctum/csrf-cookie')).toBe(`${api}/sanctum/csrf-cookie`)
  })

  it('sends app routes to index.html', () => {
    for (const path of ['/', '/recipes/12', '/login', '/apiary', '/sanctuary']) {
      expect(resolve(path)).toBe('/index.html')
    }
  })

  it('keeps the catch-all last and both forwarding rules on one https origin', () => {
    const last = config.rewrites.at(-1)
    expect(last).toEqual({ source: '/(.*)', destination: '/index.html' })
    const origins = config.rewrites.slice(0, -1).map((r) => new URL(r.destination.replace(/:\w+\*/, '')).origin)
    expect(new Set(origins).size).toBe(1)
    expect(origins[0].startsWith('https://')).toBe(true)
  })

  it('keeps the security headers on every path', () => {
    const all = config.headers.find((h) => h.source === '/(.*)')
    const keys = all.headers.map((h) => h.key)
    expect(keys).toEqual(
      expect.arrayContaining([
        'Strict-Transport-Security',
        'X-Content-Type-Options',
        'Referrer-Policy',
        'X-Frame-Options',
        'Permissions-Policy',
      ]),
    )
  })
})

describe('production build check', () => {
  const ready = configText.replaceAll(API_HOST_PLACEHOLDER, 'api.example.com')
  const env = {
    VERCEL: '1',
    VITE_API_URL: 'https://app.example.com',
    [WAKE_URL_ENV]: 'https://api.example.com',
  }

  it('does nothing outside Vercel', () => {
    expect(findProductionConfigErrors({}, configText)).toEqual([])
  })

  it('fails while vercel.json still uses the placeholder host', () => {
    const errors = findProductionConfigErrors(env, configText)
    expect(errors).toHaveLength(2)
    expect(errors.join(' ')).toContain(API_HOST_PLACEHOLDER)
  })

  it('passes once the host is filled in and VITE_API_URL is the app origin', () => {
    expect(findProductionConfigErrors(env, ready)).toEqual([])
    expect(findProductionConfigErrors({ ...env, VITE_API_URL: 'https://app.example.com/' }, ready)).toEqual([])
  })

  it('rejects a missing, non-https, path-carrying or direct API VITE_API_URL', () => {
    for (const value of [
      undefined,
      ' ',
      'http://app.example.com',
      'https://app.example.com/api/v1',
      'https://rasalanka-api.onrender.com',
      'https://rasalanka-api.containers.snapdeploy.app',
    ]) {
      expect(findProductionConfigErrors({ VERCEL: '1', VITE_API_URL: value }, ready)).not.toEqual([])
    }
  })

  it('requires the wake-up URL so Option B can open the container page', () => {
    const errors = findProductionConfigErrors({ VERCEL: '1', VITE_API_URL: 'https://app.example.com' }, ready)
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain(WAKE_URL_ENV)
  })

  it('requires the wake-up URL to be the same https origin vercel.json forwards to', () => {
    for (const value of [
      'http://api.example.com',
      'https://api.example.com/wake',
      'https://other.example.com',
      'https://api.example.com.attacker.test',
    ]) {
      expect(findProductionConfigErrors({ ...env, [WAKE_URL_ENV]: value }, ready)).not.toEqual([])
    }
    expect(findProductionConfigErrors({ ...env, [WAKE_URL_ENV]: 'https://api.example.com/' }, ready)).toEqual([])
  })

  it('rejects a vercel.json without the forwarding rules', () => {
    const bare = JSON.stringify({ rewrites: [{ source: '/(.*)', destination: '/index.html' }] })
    expect(findProductionConfigErrors(env, bare)).toHaveLength(2)
  })
})

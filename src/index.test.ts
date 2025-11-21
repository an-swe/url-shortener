import { env, createExecutionContext, waitOnExecutionContext } from 'cloudflare:test';
import { describe, it, expect, beforeAll } from 'vitest';
import worker, { UrlShortener, Env } from './index';

describe('Url Shortener Worker', () => {
  beforeAll(async () => {
    await env.home_db.exec(
      "CREATE TABLE IF NOT EXISTS urls (id INTEGER PRIMARY KEY AUTOINCREMENT, short_code TEXT UNIQUE, long_url TEXT, created_at INTEGER);"
    );
  });

  it('should return 404 for unknown path', async () => {
    const request = new Request('http://example.com/unknown');
    const ctx = createExecutionContext();
    const response = await worker.fetch(request, env, ctx);
    await waitOnExecutionContext(ctx);
    expect(response.status).toBe(404);
  });

  it('should create a short URL', async () => {
    const request = new Request('http://example.com/api/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ longUrl: 'https://example.com' }),
    });
    const ctx = createExecutionContext();
    const response = await worker.fetch(request, env, ctx);
    await waitOnExecutionContext(ctx);
    
    expect(response.status).toBe(200);
    const body = await response.json() as any;
    expect(body.shortCode).toBeDefined();
    expect(body.shortCode).toHaveLength(6);
  });

  it('should return 400 if longUrl is missing', async () => {
    const request = new Request('http://example.com/api/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const ctx = createExecutionContext();
    const response = await worker.fetch(request, env, ctx);
    await waitOnExecutionContext(ctx);
    
    expect(response.status).toBe(400);
  });

  it('should list URLs', async () => {
    // First create one
    const createReq = new Request('http://example.com/api/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ longUrl: 'https://test.com' }),
    });
    const ctx1 = createExecutionContext();
    await worker.fetch(createReq, env, ctx1);
    await waitOnExecutionContext(ctx1);

    // Then list
    const request = new Request('http://example.com/api/urls');
    const ctx2 = createExecutionContext();
    const response = await worker.fetch(request, env, ctx2);
    await waitOnExecutionContext(ctx2);

    expect(response.status).toBe(200);
    const body = await response.json() as any[];
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);
    expect(body[0].long_url).toBe('https://test.com');
  });

  it('should redirect to long URL', async () => {
    // First create one
    const createReq = new Request('http://example.com/api/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ longUrl: 'https://redirect-me.com' }),
    });
    const ctx1 = createExecutionContext();
    const createRes = await worker.fetch(createReq, env, ctx1);
    await waitOnExecutionContext(ctx1);
    const { shortCode } = await createRes.json() as any;

    // Then access it
    const request = new Request(`http://example.com/${shortCode}`);
    const ctx2 = createExecutionContext();
    const response = await worker.fetch(request, env, ctx2);
    await waitOnExecutionContext(ctx2);

    expect(response.status).toBe(302);
    expect(response.headers.get('Location')).toBe('https://redirect-me.com/');
  });

  it('should return 404 for non-existent short code', async () => {
    const request = new Request('http://example.com/nonexistent');
    const ctx = createExecutionContext();
    const response = await worker.fetch(request, env, ctx);
    await waitOnExecutionContext(ctx);
    
    expect(response.status).toBe(404);
  });
});

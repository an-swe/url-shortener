export interface Env {
  home_db: D1Database;
}

export class UrlShortener {
  constructor(private env: Env) {}

  async handle(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (request.method === "POST" && pathname === "/api/shorten") {
      return this.shortenUrl(request);
    }

    if (request.method === "GET" && pathname === "/api/urls") {
      return this.listUrls();
    }

    const match = pathname.match(/^\/([a-zA-Z0-9]+)$/);
    if (request.method === "GET" && match) {
      return this.redirect(match[1]);
    }

    return new Response("Not Found", { status: 404 });
  }

  private async shortenUrl(request: Request): Promise<Response> {
    try {
      const { longUrl } = await request.json() as any;

      if (!longUrl) {
        return new Response("Missing longUrl", { status: 400 });
      }

      const shortCode = Math.random().toString(36).substring(2, 8);

      await this.env.home_db.prepare(
        "INSERT INTO urls (short_code, long_url, created_at) VALUES (?, ?, ?)"
      ).bind(shortCode, longUrl, Date.now()).run();

      return Response.json({ shortCode });
    } catch (e) {
      return new Response("Error creating short URL", { status: 500 });
    }
  }

  private async listUrls(): Promise<Response> {
    const { results } = await this.env.home_db.prepare(
      "SELECT * FROM urls ORDER BY created_at DESC"
    ).all();
    return Response.json(results);
  }

  private async redirect(shortCode: string): Promise<Response> {
    const { results } = await this.env.home_db.prepare(
      "SELECT long_url FROM urls WHERE short_code = ?"
    ).bind(shortCode).all();

    if (results.length > 0) {
      // @ts-ignore
      return Response.redirect(results[0].long_url, 302);
    } else {
      return new Response("URL not found", { status: 404 });
    }
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const shortener = new UrlShortener(env);
    return shortener.handle(request);
  },
};
# Url Shortener

A simple URL shortener built with Cloudflare Workers and D1.

## Usage

### Start Development Server

```bash
npx wrangler dev
```

### API Endpoints

#### 1. Shorten URL

**POST** `/api/shorten`

Accepts JSON body.

**Example:**
```bash
curl -X POST -H "Content-Type: application/json" -d '{"longUrl": "https://google.com"}' http://localhost:8787/api/shorten
```

**Response:**
```json
{
  "shortCode": "abc123"
}
```

#### 2. List URLs

**GET** `/api/urls`

Returns a list of all shortened URLs.

```bash
curl http://localhost:8787/api/urls
```

#### 3. Redirect

**GET** `/:shortCode`

Redirects to the original URL.

```bash
curl -v http://localhost:8787/abc123
```

## Database Setup

Initialize the database schema:

```bash
npx wrangler d1 execute home_db --file=schema.sql --local
```

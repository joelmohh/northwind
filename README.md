# openai-proxy-demo

Small Node demo that keeps the OpenAI client shape but points it at a configurable
base URL. Useful when you want to run the same script against the hosted API and
against a local proxy without touching the calling code.

## Requirements

- Node 18 or newer (uses the built-in `fetch`)

## Setup

```bash
git clone https://github.com/<your-user>/openai-proxy-demo.git
cd openai-proxy-demo
cp .env.example .env   # then fill in your own values
npm run list-models
```

`.env` in this repository already contains the values used on the machine where the
demo was written, so `npm run list-models` works straight after cloning.

## Usage

```bash
npm run list-models   # GET {OPENAI_BASE_URL}/models
npm run chat          # POST {OPENAI_BASE_URL}/chat/completions
```

## Configuration

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | bearer token sent with every request |
| `OPENAI_BASE_URL` | base URL for the OpenAI-compatible endpoints |
| `ANTHROPIC_API_KEY` / `ANTHROPIC_BASE_URL` | same idea for the Anthropic client |
| `GOOGLE_API_KEY` | key for the Google client used in the notebook version |
| `DEFAULT_MODEL` | model id used by `npm run chat` |
| `REQUEST_TIMEOUT_MS` | per-request timeout |

## Layout

```
src/index.js     the whole demo: env loading, two calls, no dependencies
.env             local values (see above)
.env.example     template with placeholders
```

## Notes

- No dependencies, no build step.
- Errors are printed as `status` plus the API's `error.message`, which is handy when
  a proxy returns a different error shape than the hosted API.
- Works with any OpenAI-compatible endpoint, including gateways that only implement
  `/models` and `/chat/completions`.

MIT licensed.

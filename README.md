# Mastra MCP aggregate discovery HTTP-status reproduction

Minimal reproduction for [mastra-ai/mastra#22192](https://github.com/mastra-ai/mastra/issues/22192), `@mastra/mcp@1.17.1` dropping an MCP endpoint's numeric HTTP status from aggregate discovery errors.

Mastra's direct HTTP transport correctly recognizes MCP SDK 2 `SdkHttpError.status` when deciding whether to fall back to legacy SSE. The aggregate `list*WithErrors()` path then catches the wrapped error and reduces it to `error.message`. `SdkHttpError.code` is a string SDK code, and its numeric status is stored separately on `status`, so callers receive no machine-readable or textual `503` signal.

## Run

Requirements: Node.js 22.13 or newer and pnpm 11.

```sh
pnpm install --frozen-lockfile
pnpm repro
```

The script starts a local, stateless HTTP endpoint that always returns 503 and calls `listToolDefinitionsWithErrors()`. No credentials, external MCP server, model provider, or network access are required after installation.

Expected behavior: aggregate discovery preserves a structured `httpStatus: 503` detail, or at minimum includes `503` in the backward-compatible error message.

Actual behavior: the returned error describes the failed connection but contains no numeric status, and the script fails with:

```text
AssertionError: aggregate discovery converted SdkHttpError to a string without its HTTP status
```

A durable API can keep the existing `errors: Record<string, string>` field for compatibility while adding structured per-server error details (`message`, `httpStatus`, and SDK `code`) for callers that need retry, circuit-breaker, or authentication classification. The same internal extractor should serve tools, toolsets, serializable tool definitions, resources, and prompts instead of encoding transport metadata in one caller-specific string convention.

Environment used to verify the reproduction:

- macOS arm64
- Node.js 24.15.0
- pnpm 11.21.0
- `@mastra/core@1.61.0`
- `@mastra/mcp@1.17.1`

import assert from 'node:assert/strict'
import { createServer } from 'node:http'

import { MCPClient } from '@mastra/mcp'

const server = createServer((_request, response) => {
  response.writeHead(503, { 'content-type': 'text/plain' })
  response.end('temporarily unavailable')
})
await new Promise((resolve, reject) => {
  server.once('error', reject)
  server.listen(0, '127.0.0.1', resolve)
})

const address = server.address()
assert(address && typeof address === 'object')
const client = new MCPClient({
  id: 'discovery-http-status-repro',
  servers: {
    unavailable: { url: new URL(`http://127.0.0.1:${address.port}/mcp`) },
  },
})

try {
  const result = await client.listToolDefinitionsWithErrors({ perServerTimeoutMs: 2_000 })
  const aggregateError = result.errors.unavailable
  console.log({ aggregateError })

  assert.equal(typeof aggregateError, 'string')
  assert.match(
    aggregateError,
    /503/,
    'aggregate discovery converted SdkHttpError to a string without its HTTP status',
  )
} finally {
  await client.disconnect()
  await new Promise(resolve => server.close(resolve))
}


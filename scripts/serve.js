import { createReadStream, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))
const publicRoot = join(projectRoot, 'src')
const requestedPort = process.env.PORT || process.argv[2] || '4173'
const port = Number.parseInt(requestedPort, 10)
const host = process.env.HOST || '127.0.0.1'

const MIME_TYPES = Object.freeze({
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.webp': 'image/webp'
})

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  process.stderr.write(`Invalid port: ${requestedPort}\n`)
  process.exit(1)
}

const sendText = (response, statusCode, message) => {
  response.writeHead(statusCode, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store'
  })
  response.end(message)
}

const server = createServer((request, response) => {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.setHeader('Allow', 'GET, HEAD')
      sendText(response, 405, 'Method not allowed')
      return
    }

    const requestUrl = new URL(request.url || '/', 'http://localhost')
    let pathname

    try {
      pathname = decodeURIComponent(requestUrl.pathname)
    } catch {
      sendText(response, 400, 'Bad request')
      return
    }

    if (pathname === '/') {
      pathname = '/index.html'
    }

    const filePath = resolve(join(publicRoot, pathname))
    const rootPrefix = publicRoot.endsWith(sep) ? publicRoot : `${publicRoot}${sep}`

    if (!filePath.startsWith(rootPrefix)) {
      sendText(response, 403, 'Forbidden')
      return
    }

    let stats

    try {
      stats = statSync(filePath)
    } catch {
      sendText(response, 404, 'Not found')
      return
    }

    if (!stats.isFile()) {
      sendText(response, 404, 'Not found')
      return
    }

    response.writeHead(200, {
      'Content-Type': MIME_TYPES[extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Content-Length': stats.size,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    })

    if (request.method === 'HEAD') {
      response.end()
      return
    }

    createReadStream(filePath).pipe(response)
  } catch {
    sendText(response, 500, 'The local garden server encountered an error.')
  }
})

server.listen(port, host, () => {
  process.stdout.write(`Lumenfall is growing at http://${host}:${port}/\n`)
  process.stdout.write('Press Ctrl+C to stop the local server.\n')
})

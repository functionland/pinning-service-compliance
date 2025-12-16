import { RemotePinningServiceClient, Configuration } from '@ipfs-shipyard/pinning-service-client'

import * as http from 'http'
import * as https from 'https'
import { URL } from 'url'
import { requestResponseLogger, RequestResponseLoggerOptions } from './middleware/requestReponseLogger.js'
import type { ServiceAndTokenPair } from './types.js'

function clientFromServiceAndTokenPair ([endpointUrl, accessToken]: ServiceAndTokenPair, middleWareOptions?: Omit<RequestResponseLoggerOptions, 'pair'>): RemotePinningServiceClient {
  const requestResponseLoggerOptions: RequestResponseLoggerOptions = { ...middleWareOptions, pair: [endpointUrl, accessToken] }

  const config = new Configuration({
    endpointUrl,
    accessToken,
    fetchApi: async (url: RequestInfo | URL, init?: RequestInit) => {
      if (typeof url === 'string') {
        const parsed = new URL(url)
        const module = parsed.protocol === 'https:' ? https : http
        let headers: Record<string, string> = { ...(init?.headers as Record<string, string> || {}), 'User-Agent': 'curl/7.81.0', 'Accept': '*/*', 'Connection': 'close' }
        const options = {
          hostname: parsed.hostname,
          port: parsed.port,
          path: parsed.pathname + parsed.search,
          method: init?.method || 'GET',
          headers
        }
        return new Promise<Response>((resolve, reject) => {
          const req = module.request(options, (res) => {
            const chunks: Buffer[] = []
            res.on('data', (chunk) => chunks.push(chunk))
            res.on('end', () => {
              let body = Buffer.concat(chunks)
              if (body.length === 0) {
                body = Buffer.from('{"count":0,"results":null}')
              }
              const response = new Response(body, {
                status: res.statusCode,
                statusText: res.statusMessage,
                headers: res.headers as any
              })
              resolve(response)
            })
          })
          req.on('error', reject)
          if (init?.body) {
            req.write(init.body)
          }
          req.end()
        })
      } else {
        throw new Error('Request object not supported')
      }
    },
    middleware: [
      requestResponseLogger(requestResponseLoggerOptions)
    ]
  })

  return new RemotePinningServiceClient(config)
}

export { clientFromServiceAndTokenPair }

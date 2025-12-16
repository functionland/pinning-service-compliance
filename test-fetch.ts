import { RemotePinningServiceClient, Configuration } from '@ipfs-shipyard/pinning-service-client'

const config = new Configuration({
  endpointUrl: "http://127.0.0.1:6000",
  accessToken: undefined,
  fetchApi: async (url: RequestInfo | URL, init?: RequestInit) => {
    const abortController = new AbortController()
    const { signal } = abortController
    setTimeout(() => abortController.abort(), 60000)
    console.log('Calling fetch with url:', url, 'init.method:', init?.method, 'signal aborted:', signal.aborted, 'init.signal:', init?.signal?.aborted)
    try {
      const res = await fetch(url, {
        ...init,
        signal: init?.signal ?? signal
      })
      console.log('Fetch succeeded')
      return res
    } catch (err) {
      console.log('Fetch threw:', err.message, err.name)
      throw err
    }
  }
})

const client = new RemotePinningServiceClient(config)

client.pinsGet({}).then(() => console.log('Success')).catch(err => console.log('Error:', err))

import { AxiosError } from 'axios'
import { vi } from 'vitest'
import api from '../api/client'

// Replaces only the network layer, so the real interceptors in api/client.js are tested too.
// `replies` maps "method url" to [status, body]. A missing entry acts like a network failure.
export function fakeApi(replies) {
  const adapter = vi.fn(async (config) => {
    const reply = replies[`${config.method} ${config.url}`]
    if (!reply) throw new AxiosError('Network Error', 'ERR_NETWORK', config)

    const [status, data] = reply
    const response = { status, data, headers: {}, config }
    if (status >= 400) throw new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, null, response)
    return response
  })
  api.defaults.adapter = adapter
  return adapter
}

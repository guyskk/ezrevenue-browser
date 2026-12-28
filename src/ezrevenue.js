import { SignJWT, jwtVerify } from 'jose'
import { generateRandomString } from './stringRandom.js'

export function EzrevenueClient({ projectId, projectSecret }) {
  const BASE_URL = 'https://revenue.ezboti.com/api/v1/server'
  const self = {
    async decodeToken(token) {
      const secret = new TextEncoder().encode(projectSecret)
      const { payload } = await jwtVerify(token, secret)
      return payload.result
    },
    async encodeToken(payload) {
      payload.nonce = generateRandomString(16) // 随机字符串，32个字符以内
      const secret = new TextEncoder().encode(projectSecret)
      const jwt = new SignJWT(payload).setProtectedHeader({
        alg: 'HS256',
        project_id: projectId,
      }).setExpirationTime('30m') // 过期时间 30 分钟
      const token = await jwt.sign(secret)
      return token
    },
    sendRequest({ url, content }) {
      return fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: content,
      })
    },
    async call(api, params) {
      const token = await self.encodeToken({ method: api, params: params })
      const url = BASE_URL + '/' + api
      const response = await self.sendRequest({ url, content: token })
      const text = await response.text()
      if (!response.ok) {
        const error = new Error(
          `${api} failed status=${response.status}, body ==> ${text}`
        )
        error.status = response.status
        error.body = text
        throw error
      }
      return await self.decodeToken(text)
    },
  }
  return self
}

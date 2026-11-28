import 'server-only'

import { createSign } from 'node:crypto'
import { readFileSync } from 'node:fs'

/**
 * FCM HTTP v1 발송 — 외부 라이브러리 없이 Node 내장 crypto(서비스 계정 JWT RS256) + fetch.
 * iOS·Android 모두 FCM 토큰을 쓴다(iOS는 앱이 Firebase Messaging SDK로 APNs 토큰을 FCM 토큰으로 바꿔 보냄).
 *
 * 인증 정보 (둘 중 하나):
 *  - FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY  (Vercel 권장, 키의 줄바꿈은 \n 그대로)
 *  - FIREBASE_SERVICE_ACCOUNT_PATH  (로컬 개발용: 서비스 계정 JSON 파일 경로)
 */

type ServiceAccount = { projectId: string; clientEmail: string; privateKey: string }

const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const FCM_SCOPE = 'https://www.googleapis.com/auth/firebase.messaging'

let cachedAccount: ServiceAccount | null | undefined
let cachedAccessToken: { token: string; expiresAt: number } | null = null

export function getFcmServiceAccount(): ServiceAccount | null {
  if (cachedAccount !== undefined) return cachedAccount

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim()
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim()
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n').trim()
  if (projectId && clientEmail && privateKey) {
    cachedAccount = { projectId, clientEmail, privateKey }
    return cachedAccount
  }

  const path = process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim()
  if (path) {
    try {
      const json = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>
      if (
        typeof json.project_id === 'string' &&
        typeof json.client_email === 'string' &&
        typeof json.private_key === 'string'
      ) {
        cachedAccount = {
          projectId: json.project_id,
          clientEmail: json.client_email,
          privateKey: json.private_key,
        }
        return cachedAccount
      }
      console.error('[push] FIREBASE_SERVICE_ACCOUNT_PATH 파일에 project_id/client_email/private_key가 없습니다.')
    } catch (err) {
      console.error('[push] 서비스 계정 파일을 읽지 못했습니다:', err)
    }
  }

  cachedAccount = null
  return null
}

function base64url(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url')
}

async function getAccessToken(account: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  if (cachedAccessToken && cachedAccessToken.expiresAt - 60 > now) return cachedAccessToken.token

  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claims = base64url(
    JSON.stringify({
      iss: account.clientEmail,
      scope: FCM_SCOPE,
      aud: TOKEN_URL,
      iat: now,
      exp: now + 3600,
    }),
  )
  const signer = createSign('RSA-SHA256')
  signer.update(`${header}.${claims}`)
  const signature = signer.sign(account.privateKey).toString('base64url')

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${header}.${claims}.${signature}`,
    }),
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) {
    throw new Error(`FCM 인증 실패 (${res.status}): ${(await res.text()).slice(0, 300)}`)
  }
  const data = (await res.json()) as { access_token: string; expires_in: number }
  cachedAccessToken = { token: data.access_token, expiresAt: now + data.expires_in }
  return data.access_token
}

export type FcmMessage = {
  title: string
  body: string
  /** 문자열 값만 (FCM data 규칙) */
  data?: Record<string, string>
}

/** ok: 전송 접수 / invalid: 토큰 만료·삭제됨(DB에서 지울 것) / error: 일시 오류 */
export type FcmResult = 'ok' | 'invalid' | 'error'

export async function sendFcm(token: string, message: FcmMessage): Promise<FcmResult> {
  const account = getFcmServiceAccount()
  if (!account) return 'error'

  let accessToken: string
  try {
    accessToken = await getAccessToken(account)
  } catch (err) {
    console.error('[push]', err)
    return 'error'
  }

  const res = await fetch(
    `https://fcm.googleapis.com/v1/projects/${account.projectId}/messages:send`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: {
          token,
          notification: { title: message.title, body: message.body },
          data: message.data,
          android: { priority: 'HIGH', notification: { sound: 'default' } },
          apns: { payload: { aps: { sound: 'default' } } },
        },
      }),
      signal: AbortSignal.timeout(8000),
    },
  ).catch((err: unknown) => {
    console.error('[push] FCM 요청 실패:', err)
    return null
  })
  if (!res) return 'error'
  if (res.ok) return 'ok'

  const text = await res.text()
  // 404 UNREGISTERED: 앱 삭제·토큰 갱신 / 400 INVALID_ARGUMENT + 토큰 문구: 형식이 틀린 토큰
  if (res.status === 404 || text.includes('UNREGISTERED')) return 'invalid'
  if (res.status === 400 && /registration token/i.test(text)) return 'invalid'
  if (res.status === 401) cachedAccessToken = null
  console.error(`[push] FCM 발송 실패 (${res.status}): ${text.slice(0, 300)}`)
  return 'error'
}

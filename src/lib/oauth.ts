import { makeRedirectUri } from 'expo-auth-session'
import * as WebBrowser from 'expo-web-browser'
import * as Crypto from 'expo-crypto'

// Complete any pending deep-link auth session when the app is (re)opened.
WebBrowser.maybeCompleteAuthSession()

export type OAuthProvider = 'google' | 'github'

type ProviderConfig = {
    clientId: string
    scopes: string
    authorizeUrl: string
}

const OAUTH_CONFIG: Record<OAuthProvider, ProviderConfig> = {
    google: {
        clientId: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '',
        scopes: 'openid profile email',
        authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    },
    github: {
        clientId: process.env.EXPO_PUBLIC_GITHUB_CLIENT_ID || '',
        scopes: 'read:user user:email',
        authorizeUrl: 'https://github.com/login/oauth/authorize',
    },
}

function randomHex(byteLength: number): string {
    const bytes = Crypto.getRandomBytes(byteLength)
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export type OAuthResult = {
    code: string
    redirectUri: string
}

/**
 * Opens the provider's authorization screen, captures the authorization code,
 * and validates the state parameter. Returns `null` when the user cancels.
 *
 * The returned { code, redirectUri } are sent to the backend, which performs the
 * token exchange using the (backend-only) client secret. The mobile app never
 * holds a client secret.
 */
export async function startOAuthFlow(provider: OAuthProvider): Promise<OAuthResult | null> {
    const config = OAUTH_CONFIG[provider]
    if (!config.clientId) {
        throw new Error(
            `${provider} client ID is not configured. Set EXPO_PUBLIC_${provider.toUpperCase()}_CLIENT_ID in .env`
        )
    }

    const redirectUri = makeRedirectUri({ path: '/auth/callback', scheme: 'socialsync' })
    const state = randomHex(16)

    const params = new URLSearchParams({
        client_id: config.clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: config.scopes,
        state,
    })

    if (provider === 'google') {
        params.set('access_type', 'offline')
        params.set('prompt', 'consent')
    }

    const authorizeUrl = `${config.authorizeUrl}?${params.toString()}`
    const result = await WebBrowser.openAuthSessionAsync(authorizeUrl, redirectUri)

    if (result.type !== 'success') return null // user cancelled the flow

    const callbackUrl = new URL(result.url)
    const error = callbackUrl.searchParams.get('error')
    if (error) {
        const detail = callbackUrl.searchParams.get('error_description')
        throw new Error(`OAuth error: ${error}${detail ? ` (${detail})` : ''}`)
    }

    const returnedState = callbackUrl.searchParams.get('state')
    if (returnedState !== state) {
        throw new Error('OAuth state mismatch — request blocked for safety. Please try again.')
    }

    const code = callbackUrl.searchParams.get('code')
    if (!code) {
        throw new Error('No authorization code returned by the provider.')
    }

    return { code, redirectUri }
}
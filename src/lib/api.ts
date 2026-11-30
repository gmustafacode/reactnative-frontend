import axios from 'axios'
import * as SecureStore from 'expo-secure-store'
import AsyncStorage from '@react-native-async-storage/async-storage'

const DEPLOYED_API_URL = 'https://mobile-backend-omega.vercel.app/api'
export const BASE_API_URL = process.env.EXPO_PUBLIC_API_URL || DEPLOYED_API_URL
export const API_URL = BASE_API_URL

let unauthorizedHandler: (() => void) | undefined

export function setUnauthorizedHandler(handler?: () => void) {
    unauthorizedHandler = handler
}

export function getApiErrorMessage(error: unknown, fallback: string) {
    if (axios.isAxiosError(error)) {
        if (!error.response) return `Cannot reach ${API_URL}. Check the deployed backend URL and your internet connection.`
        return error.response.data?.message || fallback
    }
    return error instanceof Error ? error.message : fallback
}

async function getToken(): Promise<string | null> {
    try {
        return await SecureStore.getItemAsync('token')
    } catch {
        return await AsyncStorage.getItem('token')
    }
}

async function clearTokens(): Promise<void> {
    await SecureStore.deleteItemAsync('token')
    await SecureStore.deleteItemAsync('user')
    await AsyncStorage.multiRemove(['token', 'user'])
}

const api = axios.create({
    baseURL: BASE_API_URL,
    headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use(async (config) => {
    const token = await getToken()
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        // Only clear the user session token when the backend actually reports
        // the CortexAI session itself is invalid. 401s caused by social-platform
        // reauth (e.g. LinkedIn LINKEDIN_REAUTH_REQUIRED) must NOT log the user out.
        if (error.response?.status === 401) {
            const data = error.response?.data
            const isSocialReauth = data?.code === 'LINKEDIN_REAUTH_REQUIRED' || data?.requiresReconnect === true
            if (!isSocialReauth) {
                await clearTokens()
                unauthorizedHandler?.()
            }
        }
        return Promise.reject(error)
    },
)

export const authApi = {
    login: (email: string, password: string) =>
        api.post<{ token: string; user: any }>('/auth/login', { email: email.trim().toLowerCase(), password }),
    register: (name: string, email: string, password: string) =>
        api.post<{ token: string; user: any }>('/auth/register', { name: name.trim(), email: email.trim().toLowerCase(), password }),
    googleAuth: (code: string, redirectUri: string) =>
        api.post<{ token: string; user: any }>('/auth/google', { code, redirectUri }),
    githubAuth: (code: string, redirectUri: string) =>
        api.post<{ token: string; user: any }>('/auth/github', { code, redirectUri }),
    linkAccount: (provider: string, providerId: string) =>
        api.post('/auth/link', { provider, providerId }),
    getMe: () => api.get<{ user: any }>('/auth/me'),
}

export default api

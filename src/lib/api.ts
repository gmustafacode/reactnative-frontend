import axios from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'

const DEPLOYED_API_URL = 'https://newproject-chi-gold.vercel.app/api'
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

const api = axios.create({
    baseURL: BASE_API_URL,
    headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use(async (config) => {
    const token = await AsyncStorage.getItem('token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        if (error.response?.status === 401) {
            await AsyncStorage.multiRemove(['token', 'user'])
            unauthorizedHandler?.()
        }
        return Promise.reject(error)
    },
)

export default api

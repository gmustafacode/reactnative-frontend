import * as SecureStore from 'expo-secure-store'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, PropsWithChildren, useContext, useEffect, useState } from 'react'
import { authApi, setUnauthorizedHandler } from '../lib/api'
import { User, AuthProvider as AuthProviderType } from '../types'

type AuthContextValue = {
    user: User | null
    token: string | null
    isLoading: boolean
    login: (email: string, password: string) => Promise<void>
    register: (name: string, email: string, password: string) => Promise<void>
    loginWithGoogle: () => Promise<void>
    loginWithGitHub: () => Promise<void>
    linkAccount: (provider: AuthProviderType, providerId: string) => Promise<void>
    logout: () => Promise<void>
    refreshUser: () => Promise<void>
}

type AuthResponse = { token: string; user: User }

const AuthContext = createContext<AuthContextValue | null>(null)

async function persistSession(token: string, user: User) {
    await SecureStore.setItemAsync('token', token)
    await SecureStore.setItemAsync('user', JSON.stringify(user))
    await AsyncStorage.multiSet([['token', token], ['user', JSON.stringify(user)]])
}

async function clearSession() {
    await SecureStore.deleteItemAsync('token')
    await SecureStore.deleteItemAsync('user')
    await AsyncStorage.multiRemove(['token', 'user'])
}

async function restoreSession(): Promise<{ token: string | null; user: User | null }> {
    try {
        const token = await SecureStore.getItemAsync('token')
        const userStr = await SecureStore.getItemAsync('user')
        if (token && userStr) {
            return { token, user: JSON.parse(userStr) }
        }
    } catch {
        const [tokenEntry, userEntry] = await AsyncStorage.multiGet(['token', 'user'])
        if (tokenEntry[1] && userEntry[1]) {
            try {
                return { token: tokenEntry[1], user: JSON.parse(userEntry[1]) }
            } catch {
                await AsyncStorage.multiRemove(['token', 'user'])
            }
        }
    }
    return { token: null, user: null }
}

export function AuthProvider({ children }: PropsWithChildren) {
    const [user, setUser] = useState<User | null>(null)
    const [token, setToken] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        setUnauthorizedHandler(() => {
            setToken(null)
            setUser(null)
        })

        restoreSession().then(({ token: storedToken, user: storedUser }) => {
            if (storedToken && storedUser) {
                setToken(storedToken)
                setUser(storedUser)
            }
        }).catch(() => {
            setToken(null)
            setUser(null)
        }).finally(() => {
            setIsLoading(false)
        })

        return () => setUnauthorizedHandler(undefined)
    }, [])

    const handleAuthResponse = async (data: AuthResponse) => {
        if (!data.token || !data.user) throw new Error('The authentication response did not include a session.')
        await persistSession(data.token, data.user)
        setToken(data.token)
        setUser(data.user)
    }

    const login = async (email: string, password: string) => {
        const { data } = await authApi.login(email, password)
        await handleAuthResponse(data)
    }

    const register = async (name: string, email: string, password: string) => {
        const { data } = await authApi.register(name, email, password)
        await handleAuthResponse(data)
    }

    const loginWithGoogle = async () => {
        const { startOAuthFlow } = await import('../lib/oauth')
        const result = await startOAuthFlow('google')
        if (!result) throw new Error('Google sign-in was cancelled')
        const { data } = await authApi.googleAuth(result.code, result.redirectUri)
        await handleAuthResponse(data)
    }

    const loginWithGitHub = async () => {
        const { startOAuthFlow } = await import('../lib/oauth')
        const result = await startOAuthFlow('github')
        if (!result) throw new Error('GitHub sign-in was cancelled')
        const { data } = await authApi.githubAuth(result.code, result.redirectUri)
        await handleAuthResponse(data)
    }

    const linkAccount = async (provider: AuthProviderType, providerId: string) => {
        await authApi.linkAccount(provider, providerId)
        const { data } = await authApi.getMe()
        if (data.user) {
            setUser(data.user)
            await SecureStore.setItemAsync('user', JSON.stringify(data.user))
            await AsyncStorage.setItem('user', JSON.stringify(data.user))
        }
    }

    const logout = async () => {
        await clearSession()
        setToken(null)
        setUser(null)
    }

    const refreshUser = async () => {
        try {
            const { data } = await authApi.getMe()
            if (data.user) {
                setUser(data.user)
                await SecureStore.setItemAsync('user', JSON.stringify(data.user))
                await AsyncStorage.setItem('user', JSON.stringify(data.user))
            }
        } catch {
            // Token might be invalid, logout will be triggered by interceptor
        }
    }

    return <AuthContext.Provider value={{ user, token, isLoading, login, register, loginWithGoogle, loginWithGitHub, linkAccount, logout, refreshUser }}>{children}</AuthContext.Provider>
}

export function useAuth() {
    const context = useContext(AuthContext)
    if (!context) throw new Error('useAuth must be used inside AuthProvider')
    return context
}

import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, PropsWithChildren, useContext, useEffect, useState } from 'react'
import api, { setUnauthorizedHandler } from '../lib/api'
import { User } from '../types'

type AuthContextValue = {
    user: User | null
    token: string | null
    isLoading: boolean
    login: (email: string, password: string) => Promise<void>
    register: (name: string, email: string, password: string) => Promise<void>
    logout: () => Promise<void>
}

type AuthResponse = { token: string; user: User }

const AuthContext = createContext<AuthContextValue | null>(null)

async function persistSession(token: string, user: User) {
    await AsyncStorage.multiSet([['token', token], ['user', JSON.stringify(user)]])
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

        AsyncStorage.multiGet(['token', 'user']).then(([tokenEntry, userEntry]) => {
            if (tokenEntry[1] && userEntry[1]) {
                try {
                    setToken(tokenEntry[1])
                    setUser(JSON.parse(userEntry[1]))
                } catch {
                    return AsyncStorage.multiRemove(['token', 'user'])
                }
            }
        }).catch(() => {
            setToken(null)
            setUser(null)
        }).finally(() => {
            setIsLoading(false)
        })

        return () => setUnauthorizedHandler(undefined)
    }, [])

    const login = async (email: string, password: string) => {
        const { data } = await api.post<AuthResponse>('/auth/login', { email: email.trim().toLowerCase(), password })
        if (!data.token || !data.user) throw new Error('The login response did not include a session.')
        await persistSession(data.token, data.user)
        setToken(data.token)
        setUser(data.user)
    }

    const register = async (name: string, email: string, password: string) => {
        const { data } = await api.post<AuthResponse>('/auth/register', { name: name.trim(), email: email.trim().toLowerCase(), password })
        if (!data.token || !data.user) throw new Error('The registration response did not include a session.')
        await persistSession(data.token, data.user)
        setToken(data.token)
        setUser(data.user)
    }

    const logout = async () => {
        await AsyncStorage.multiRemove(['token', 'user'])
        setToken(null)
        setUser(null)
    }

    return <AuthContext.Provider value={{ user, token, isLoading, login, register, logout }}>{children}</AuthContext.Provider>
}

export function useAuth() {
    const context = useContext(AuthContext)
    if (!context) throw new Error('useAuth must be used inside AuthProvider')
    return context
}

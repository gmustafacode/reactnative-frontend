import { NavigatorScreenParams } from '@react-navigation/native'

export type User = {
    id: string;
    name: string;
    email: string;
    image?: string;
    providers?: Array<{ provider: 'email' | 'google' | 'github'; providerId: string }>
}

export type AuthProvider = 'email' | 'google' | 'github';

export type RootStackParamList = {
    Login: undefined
    Register: undefined
    App: undefined
    MainTabs: NavigatorScreenParams<AppTabParamList> | undefined
    Analytics: undefined
    Calendar: undefined
    Queue: undefined
    Settings: undefined
    Connect: undefined
    Automation: undefined
}

export type AppTabParamList = {
    Dashboard: undefined
    Composer: undefined
    Connect: { reconnectLinkedIn?: boolean } | undefined
    Settings: undefined
}

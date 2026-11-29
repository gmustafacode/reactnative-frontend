import { NavigationContainer, DefaultTheme } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { StatusBar } from 'expo-status-bar'
import { ActivityIndicator, Text, View } from 'react-native'
import { Component, ErrorInfo, PropsWithChildren } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider, useAuth } from './src/context/AuthContext'
import { colors } from './src/theme'
import { RootStackParamList } from './src/types'
import LoginScreen from './src/screens/LoginScreen'
import RegisterScreen from './src/screens/RegisterScreen'
import AppNavigator from './src/navigation/AppNavigator'

const Stack = createNativeStackNavigator<RootStackParamList>()
const navTheme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.background, primary: colors.primary } }

type ErrorBoundaryState = { error: Error | null }

class AppErrorBoundary extends Component<PropsWithChildren, ErrorBoundaryState> {
    state: ErrorBoundaryState = { error: null }

    static getDerivedStateFromError(error: Error): ErrorBoundaryState {
        return { error }
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error('SocialSync startup error', error, info)
    }

    render() {
        if (!this.state.error) return this.props.children

        return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.background }}>
            <Text style={{ color: colors.danger, fontSize: 20, fontWeight: '700', textAlign: 'center' }}>SocialSync could not start</Text>
            <Text style={{ color: colors.muted, marginTop: 12, textAlign: 'center' }}>{this.state.error.message}</Text>
        </View>
    }
}

function RootNavigator() {
    const { token, isLoading } = useAuth()
    if (isLoading) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.primary} /></View>
    return <NavigationContainer theme={navTheme}><Stack.Navigator screenOptions={{ headerShown: false }}>{token ? <Stack.Screen name="App" component={AppNavigator} /> : <><Stack.Screen name="Login" component={LoginScreen} /><Stack.Screen name="Register" component={RegisterScreen} /></>}</Stack.Navigator></NavigationContainer>
}

export default function App() { return <AppErrorBoundary><SafeAreaProvider><AuthProvider><StatusBar style="dark" /><RootNavigator /></AuthProvider></SafeAreaProvider></AppErrorBoundary> }

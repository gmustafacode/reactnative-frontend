import { NavigationContainer, DefaultTheme } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { StatusBar } from 'expo-status-bar'
import { ActivityIndicator, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider, useAuth } from './src/context/AuthContext'
import { colors } from './src/theme'
import { RootStackParamList } from './src/types'
import LoginScreen from './src/screens/LoginScreen'
import RegisterScreen from './src/screens/RegisterScreen'
import AppNavigator from './src/navigation/AppNavigator'

const Stack = createNativeStackNavigator<RootStackParamList>()
const navTheme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.background, primary: colors.primary } }

function RootNavigator() {
    const { token, isLoading } = useAuth()
    if (isLoading) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.primary} /></View>
    return <NavigationContainer theme={navTheme}><Stack.Navigator screenOptions={{ headerShown: false }}>{token ? <Stack.Screen name="App" component={AppNavigator} /> : <><Stack.Screen name="Login" component={LoginScreen} /><Stack.Screen name="Register" component={RegisterScreen} /></>}</Stack.Navigator></NavigationContainer>
}

export default function App() { return <SafeAreaProvider><AuthProvider><StatusBar style="dark" /><RootNavigator /></AuthProvider></SafeAreaProvider> }

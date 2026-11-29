import { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useState } from 'react'
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, Text, View, TextInput } from 'react-native'
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons'
import { FormField } from '../components/FormField'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuth } from '../context/AuthContext'
import { getApiErrorMessage } from '../lib/api'
import { colors, styles } from '../theme'
import { RootStackParamList } from '../types'
import { OAuthButton } from '../components/OAuthButton'

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>
export default function LoginScreen({ navigation }: Props) {
    const { login, loginWithGoogle, loginWithGitHub } = useAuth()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const [oauthLoading, setOAuthLoading] = useState<'google' | 'github' | null>(null)

    async function submit() {
        if (!email || !password) return Alert.alert('Missing details', 'Enter your email and password.')
        setLoading(true)
        try {
            await login(email.trim(), password)
        } catch (error: unknown) {
            Alert.alert('Sign in failed', getApiErrorMessage(error, 'Please check your credentials.'))
        } finally {
            setLoading(false)
        }
    }

    async function handleOAuth(provider: 'google' | 'github') {
        setOAuthLoading(provider)
        try {
            if (provider === 'google') {
                await loginWithGoogle()
            } else {
                await loginWithGitHub()
            }
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Authentication failed'
            if (!message.includes('cancelled')) {
                Alert.alert(`${provider === 'google' ? 'Google' : 'GitHub'} sign-in failed`, getApiErrorMessage(error, 'Please try again.'))
            }
        } finally {
            setOAuthLoading(null)
        }
    }

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <View style={[styles.content, { flex: 1, justifyContent: 'center' }]}>
                    <View style={{ alignItems: 'center', marginBottom: 24 }}>
                        <View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
                            <MaterialCommunityIcons name="robot-outline" size={28} color="#fff" />
                        </View>
                        <Text style={[styles.title, { marginTop: 8 }]}>SocialSync</Text>
                        <Text style={[styles.muted, { marginTop: 2, textAlign: 'center' }]}>AI-powered social media management</Text>
                    </View>
                    <View style={styles.card}>
                        <Text style={styles.heading}>Sign in</Text>
                        <Text style={[styles.muted, { marginTop: 5, marginBottom: 18 }]}>Enter your credentials to access your dashboard</Text>
                        <FormField
                            label="Email"
                            value={email}
                            onChangeText={setEmail}
                            placeholder="you@example.com"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoComplete="email"
                        />
                        <View style={{ marginBottom: 14 }}>
                            <Text style={[styles.body, { fontWeight: '600', marginBottom: 7 }]}>Password</Text>
                            <TextInput
                                placeholder="••••••••"
                                placeholderTextColor={colors.muted}
                                style={styles.input}
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry={!showPassword}
                                autoComplete="password"
                                autoCapitalize="none"
                            />
                            <Pressable
                                onPress={() => setShowPassword(!showPassword)}
                                style={{ position: 'absolute', right: 12, top: 38, padding: 4 }}
                            >
                                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.muted} />
                            </Pressable>
                        </View>
                        <Pressable
                            style={styles.button}
                            onPress={submit}
                            disabled={loading || !!oauthLoading}
                        >
                            {loading ? (
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                    <ActivityIndicator color="#fff" size="small" />
                                    <Text style={styles.buttonText}>Sign in</Text>
                                </View>
                            ) : (
                                <Text style={styles.buttonText}>Sign in</Text>
                            )}
                        </Pressable>
                        <View style={{ marginTop: 16, alignItems: 'center' }}>
                            <Text style={[styles.muted, { fontSize: 13 }]}>Or continue with</Text>
                        </View>
                        <View style={{ marginTop: 12, gap: 10 }}>
                            <OAuthButton
                                provider="google"
                                onPress={() => handleOAuth('google')}
                                loading={oauthLoading === 'google'}
                            />
                            <OAuthButton
                                provider="github"
                                onPress={() => handleOAuth('github')}
                                loading={oauthLoading === 'github'}
                            />
                        </View>
                        <Pressable
                            onPress={() => Alert.alert('Forgot Password', 'Password reset is not yet implemented. Please contact support.')}
                            style={{ marginTop: 16, paddingVertical: 8 }}
                        >
                            <Text style={{ color: colors.primary, fontWeight: '600' }}>Forgot password?</Text>
                        </Pressable>
                        <Pressable onPress={() => navigation.navigate('Register')} style={{ marginTop: 14 }}>
                            <Text style={[styles.muted, { textAlign: 'center' }]}>Don't have an account? <Text style={{ color: colors.primary, fontWeight: '600' }}>Register</Text></Text>
                        </Pressable>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}

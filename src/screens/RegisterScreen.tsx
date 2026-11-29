import { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, Pressable, Text, View, TextInput } from 'react-native'
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons'
import { FormField } from '../components/FormField'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuth } from '../context/AuthContext'
import { getApiErrorMessage } from '../lib/api'
import { colors, styles } from '../theme'
import { RootStackParamList } from '../types'
import { OAuthButton } from '../components/OAuthButton'

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>
export default function RegisterScreen({ navigation }: Props) {
    const { register, loginWithGoogle, loginWithGitHub } = useAuth()
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const [oauthLoading, setOAuthLoading] = useState<'google' | 'github' | null>(null)

    function validateEmail(email: string): boolean {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    }

    function validatePassword(password: string): { valid: boolean; message?: string } {
        if (password.length < 8) return { valid: false, message: 'Password must be at least 8 characters' }
        if (!/[A-Z]/.test(password)) return { valid: false, message: 'Password must contain at least one uppercase letter' }
        if (!/[a-z]/.test(password)) return { valid: false, message: 'Password must contain at least one lowercase letter' }
        if (!/[0-9]/.test(password)) return { valid: false, message: 'Password must contain at least one number' }
        return { valid: true }
    }

    async function submit() {
        if (!name.trim()) return Alert.alert('Missing details', 'Please enter your name.')
        if (!email.trim()) return Alert.alert('Missing details', 'Please enter your email.')
        if (!validateEmail(email)) return Alert.alert('Invalid email', 'Please enter a valid email address.')
        const pwdCheck = validatePassword(password)
        if (!pwdCheck.valid) return Alert.alert('Weak password', pwdCheck.message || 'Password does not meet requirements.')

        setLoading(true)
        try {
            await register(name.trim(), email.trim(), password)
        } catch (error: unknown) {
            Alert.alert('Registration failed', getApiErrorMessage(error, 'Please try again.'))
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
                        <Text style={styles.heading}>Create account</Text>
                        <Text style={[styles.muted, { marginTop: 5, marginBottom: 18 }]}>Start managing your social presence</Text>
                        <FormField
                            label="Full name"
                            value={name}
                            onChangeText={setName}
                            placeholder="Your name"
                            autoCapitalize="words"
                        />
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
                                placeholder="At least 8 characters with upper, lower, number"
                                placeholderTextColor={colors.muted}
                                style={styles.input}
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry={!showPassword}
                                autoComplete="new-password"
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
                            <Text style={styles.buttonText}>{loading ? 'Creating...' : 'Create account'}</Text>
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
                        <Pressable onPress={() => navigation.navigate('Login')} style={{ marginTop: 16 }}>
                            <Text style={{ color: colors.primary, textAlign: 'center', fontWeight: '600' }}>Already have an account? Sign in</Text>
                        </Pressable>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}

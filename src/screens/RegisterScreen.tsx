import { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native'
import { FormField } from '../components/FormField'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuth } from '../context/AuthContext'
import { getApiErrorMessage } from '../lib/api'
import { colors, styles } from '../theme'
import { RootStackParamList } from '../types'

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>
export default function RegisterScreen({ navigation }: Props) {
    const { register } = useAuth(); const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [loading, setLoading] = useState(false)
    async function submit() {
        if (!name || !email || password.length < 6) return Alert.alert('Check your details', 'Name and email are required. Password must be at least 6 characters.')
        setLoading(true); try { await register(name.trim(), email.trim(), password) } catch (error: unknown) { Alert.alert('Registration failed', getApiErrorMessage(error, 'Please try again.')) } finally { setLoading(false) }
    }
    return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><View style={[styles.content, { flex: 1, justifyContent: 'center' }]}><Text style={[styles.title, { textAlign: 'center' }]}>Create account</Text><Text style={[styles.muted, { textAlign: 'center', marginTop: 6, marginBottom: 28 }]}>Start managing your social presence</Text><View style={styles.card}><FormField label="Full name" value={name} onChangeText={setName} placeholder="Your name" /><FormField label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" /><FormField label="Password" value={password} onChangeText={setPassword} placeholder="At least 6 characters" secureTextEntry /><Pressable style={styles.button} onPress={submit} disabled={loading}><Text style={styles.buttonText}>{loading ? 'Creating...' : 'Create account'}</Text></Pressable></View><Pressable onPress={() => navigation.navigate('Login')}><Text style={{ color: colors.primary, textAlign: 'center', fontWeight: '600' }}>Already have an account? Sign in</Text></Pressable></View></KeyboardAvoidingView></SafeAreaView>
}

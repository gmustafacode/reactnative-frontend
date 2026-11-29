import { useEffect, useState } from 'react'
import { Alert, Pressable, Switch, Text, TextInput, View } from 'react-native'
import { Screen } from '../components/Screen'
import api from '../lib/api'
import { colors, styles } from '../theme'
import { useAuth } from '../context/AuthContext'
import { Ionicons } from '@expo/vector-icons'

export default function SettingsScreen() {
    const { user, linkAccount, logout } = useAuth()
    const [prefs, setPrefs] = useState<any>({ emailNotifications: false, autoApprove: false, schedulingEnabled: true, webhookUrl: '' })
    const [saving, setSaving] = useState(false)
    const [linking, setLinking] = useState<'google' | 'github' | null>(null)

    useEffect(() => {
        api.get('/preferences').then(({ data }: { data: any }) => setPrefs((current: any) => ({ ...current, ...(data.preferences || data) }))).catch(() => { })
    }, [])

    async function save() {
        setSaving(true)
        try {
            await api.put('/preferences', prefs)
            Alert.alert('Saved', 'Settings updated.')
        } catch {
            Alert.alert('Could not save', 'Please try again.')
        } finally {
            setSaving(false)
        }
    }

    function toggle(key: string, value: boolean) {
        setPrefs((current: any) => ({ ...current, [key]: value }))
    }

    const hasGoogle = user?.providers?.some(p => p.provider === 'google')
    const hasGithub = user?.providers?.some(p => p.provider === 'github')

    async function handleLink(provider: 'google' | 'github') {
        setLinking(provider)
        try {
            // This would open OAuth flow similar to login but for linking
            Alert.alert('Link Account', `Link ${provider} account - implementation would open OAuth flow and call linkAccount`)
        } catch (error) {
            Alert.alert('Link failed', 'Please try again.')
        } finally {
            setLinking(null)
        }
    }

    async function handleLogout() {
        Alert.alert('Sign out', 'Are you sure you want to sign out?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign out', onPress: () => logout(), style: 'destructive' }
        ])
    }

    return (
        <Screen title="Settings" subtitle="Manage your account and automation preferences.">
            <View style={styles.card}>
                <Text style={styles.heading}>Connected accounts</Text>
                <View style={{ marginTop: 8, gap: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                            <Ionicons name="logo-google" size={24} color={hasGoogle ? '#4285F4' : colors.muted} />
                            <View>
                                <Text style={styles.body}>Google</Text>
                                <Text style={[styles.muted, { fontSize: 12 }]}>{hasGoogle ? 'Connected' : 'Not connected'}</Text>
                            </View>
                        </View>
                        {hasGoogle ? (
                            <Text style={{ color: colors.success, fontWeight: '600' }}>Linked</Text>
                        ) : (
                            <Pressable onPress={() => handleLink('google')} disabled={!!linking}>
                                <Text style={{ color: colors.primary, fontWeight: '600' }}>Link</Text>
                            </Pressable>
                        )}
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                            <Ionicons name="logo-github" size={24} color={hasGithub ? '#fff' : colors.muted} />
                            <View>
                                <Text style={styles.body}>GitHub</Text>
                                <Text style={[styles.muted, { fontSize: 12 }]}>{hasGithub ? 'Connected' : 'Not connected'}</Text>
                            </View>
                        </View>
                        {hasGithub ? (
                            <Text style={{ color: colors.success, fontWeight: '600' }}>Linked</Text>
                        ) : (
                            <Pressable onPress={() => handleLink('github')} disabled={!!linking}>
                                <Text style={{ color: colors.primary, fontWeight: '600' }}>Link</Text>
                            </Pressable>
                        )}
                    </View>
                </View>
            </View>

            <View style={styles.card}>
                <Text style={styles.heading}>Automation preferences</Text>
                {[['autoApprove', 'Auto-approve AI content', 'Publish AI content without manual review.'], ['schedulingEnabled', 'Enable scheduling', 'Allow scheduled posts to publish automatically.'], ['emailNotifications', 'Email notifications', 'Receive updates about scheduled posts.']].map(([key, label, description]) => (
                    <View key={key} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                        <View style={{ flex: 1, paddingRight: 10 }}>
                            <Text style={styles.body}>{label}</Text>
                            <Text style={[styles.muted, { marginTop: 4 }]}>{description}</Text>
                        </View>
                        <Switch value={Boolean(prefs[key])} onValueChange={(value) => toggle(key, value)} trackColor={{ true: colors.primary }} />
                    </View>
                ))}
            </View>

            <View style={styles.card}>
                <Text style={styles.heading}>n8n webhook URL</Text>
                <Text style={[styles.muted, { marginTop: 6, marginBottom: 10 }]}>Use this URL to trigger SocialSync from workflows.</Text>
                <TextInput
                    value={prefs.webhookUrl || prefs.n8nWebhookUrl || ''}
                    onChangeText={(value) => setPrefs((current: any) => ({ ...current, webhookUrl: value }))}
                    placeholder="https://your-n8n-instance.com/webhook/..."
                    placeholderTextColor={colors.muted}
                    style={styles.input}
                />
            </View>

            <View style={{ marginTop: 20 }}>
                <Pressable style={[styles.button, { backgroundColor: colors.danger }]} onPress={handleLogout}>
                    <Text style={styles.buttonText}>Sign out</Text>
                </Pressable>
            </View>

            <Pressable style={[styles.button, { marginTop: 12 }]} onPress={save} disabled={saving}>
                <Text style={styles.buttonText}>{saving ? 'Saving...' : 'Save changes'}</Text>
            </Pressable>
        </Screen>
    )
}

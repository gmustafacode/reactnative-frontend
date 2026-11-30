import { useCallback, useEffect, useState } from 'react'
import { Alert, Linking, Pressable, Text, TextInput, View } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useFocusEffect } from '@react-navigation/native'
import * as WebBrowser from 'expo-web-browser'
import { Screen } from '../components/Screen'
import api, { API_URL } from '../lib/api'
import { colors, styles } from '../theme'
import { useRoute, RouteProp } from '@react-navigation/native'
import { AppTabParamList } from '../types'

const platforms = [
    { id: 'linkedin', label: 'LinkedIn', description: 'Share professional content and grow your B2B network.' },
    { id: 'x', label: 'X (Twitter)', description: 'Publish short-form updates and threads.' },
    { id: 'facebook', label: 'Facebook', description: 'Reach your page followers and communities.' },
    { id: 'instagram', label: 'Instagram', description: 'Share visual content with your audience.' },
]

export default function ConnectScreen() {
    const route = useRoute<RouteProp<AppTabParamList, 'Connect'>>()
    const [accounts, setAccounts] = useState<any[]>([])
    const [facebookPages, setFacebookPages] = useState<any[]>([])
    const [pageTarget, setPageTarget] = useState('')
    const [syncingPages, setSyncingPages] = useState(false)
    const [loading, setLoading] = useState(true)

    // Check if we need to auto-reconnect LinkedIn
    const needsLinkedInReconnect = route.params?.reconnectLinkedIn === true

    async function loadPages() { try { const { data } = await api.get('/social/facebook/pages'); setFacebookPages(data.pages || []) } catch { setFacebookPages([]) } }
    async function load() { try { const { data } = await api.get('/social/accounts'); const list = Array.isArray(data) ? data : []; setAccounts(list); if (list.some((item: any) => item.platform === 'facebook')) await loadPages() } catch { Alert.alert('Could not load accounts', 'Check the backend connection.') } finally { setLoading(false) } }
    useEffect(() => { load() }, [])
    useFocusEffect(useCallback(() => { load(); return undefined }, []))

    // Auto-initiate LinkedIn reconnect if needed
    useEffect(() => {
        if (needsLinkedInReconnect) {
            // Small delay to allow screen to mount
            const timer = setTimeout(() => {
                connect('linkedin')
            }, 500)
            return () => clearTimeout(timer)
        }
    }, [needsLinkedInReconnect])
    async function syncPages() { setSyncingPages(true); try { const payload = pageTarget.trim() ? { pageUrl: pageTarget.trim() } : {}; const { data } = await api.post('/social/facebook/sync-pages', payload); const pages = data.pages || []; setFacebookPages(pages); if (!pages.length) Alert.alert('No Facebook pages found', 'Confirm that this Facebook account has Page access and that the Meta app has pages_show_list permission.'); else { setPageTarget(''); Alert.alert('Pages synced', `${pages.length} Facebook page(s) found.`) } } catch (error: any) { Alert.alert('Facebook sync failed', error.response?.data?.message || error.response?.data?.facebookError || 'Check Facebook permissions and try again.') } finally { setSyncingPages(false) } }
    async function connect(platform: string) {
        try {
            const token = await AsyncStorage.getItem('token')
            const separator = API_URL.includes('?') ? '&' : '?'
            const authUrl = `${API_URL}/social/${platform}/connect${separator}token=${encodeURIComponent(token || '')}&mobile=1`
            await WebBrowser.openBrowserAsync(authUrl, { showTitle: true, enableBarCollapsing: true })
            await load()
        } catch {
            Alert.alert('Could not start authentication', 'Check your internet connection and try again.')
        }
    }
    async function disconnect(id: string) { try { await api.delete(`/social/accounts/${id}`); load() } catch { Alert.alert('Could not disconnect', 'Please try again.') } }
    return <Screen title="Connect platforms" subtitle="Link social accounts to publish from CortexAI.">{platforms.map((platform) => { const account = accounts.find((item) => item.platform === platform.id); return <View style={[styles.card, account && { borderColor: colors.success }]} key={platform.id}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}><View style={{ flex: 1, paddingRight: 12 }}><Text style={styles.heading}>{platform.label}</Text><Text style={[styles.muted, { marginTop: 5 }]}>{account ? account.name || account.platformUsername : platform.description}</Text></View><Text style={{ color: account ? colors.success : colors.muted, fontWeight: '700' }}>{account ? 'Connected' : 'Not connected'}</Text></View><Pressable style={[account ? styles.secondaryButton : styles.button, { marginTop: 14 }]} onPress={() => account ? disconnect(account._id) : connect(platform.id)}><Text style={account ? styles.secondaryButtonText : styles.buttonText}>{account ? 'Disconnect' : `Connect ${platform.label}`}</Text></Pressable>{platform.id === 'facebook' && account ? <View style={{ borderTopWidth: 1, borderTopColor: colors.border, marginTop: 14, paddingTop: 12 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={styles.body}>Pages ({facebookPages.length})</Text><Pressable onPress={syncPages} disabled={syncingPages}><Text style={{ color: colors.primary, fontWeight: '700' }}>{syncingPages ? 'Syncing...' : 'Sync pages'}</Text></Pressable></View><TextInput value={pageTarget} onChangeText={setPageTarget} placeholder="Optional Page ID or Facebook URL" placeholderTextColor={colors.muted} style={[styles.input, { marginTop: 10 }]} />{facebookPages.length ? facebookPages.map((page: any) => <View key={page.id} style={{ paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.border }}><Text style={styles.body}>{page.name}</Text><Text style={styles.muted}>ID: {page.id}</Text></View>) : <Text style={[styles.muted, { marginTop: 9 }]}>No Facebook pages synced yet.</Text>}</View> : null}</View> })}{!loading && accounts.length === 0 ? <Text style={styles.muted}>No accounts connected yet.</Text> : null}</Screen>
}

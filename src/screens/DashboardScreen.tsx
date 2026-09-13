import { useEffect, useState } from 'react'
import { ActivityIndicator, Alert, Pressable, RefreshControl, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from '@react-navigation/native'
import { Screen } from '../components/Screen'
import api from '../lib/api'
import { colors, styles } from '../theme'
import { useAuth } from '../context/AuthContext'

const statConfig = [
    { key: 'totalPosts', label: 'Total posts', icon: 'document-text-outline' as const, color: '#2563eb', background: '#eff6ff' },
    { key: 'published', label: 'Published', icon: 'paper-plane-outline' as const, color: '#0f9d75', background: '#eafaf4' },
    { key: 'scheduled', label: 'Scheduled', icon: 'time-outline' as const, color: '#c77b16', background: '#fff7e8' },
    { key: 'queued', label: 'Queued', icon: 'layers-outline' as const, color: '#7357b8', background: '#f3efff' },
]

const statusConfig: Record<string, { color: string; icon: keyof typeof Ionicons.glyphMap }> = {
    published: { color: colors.success, icon: 'checkmark-circle' },
    scheduled: { color: colors.warning, icon: 'time' },
    queued: { color: '#7357b8', icon: 'layers' },
    approved: { color: '#287bb5', icon: 'checkmark-circle-outline' },
    pending: { color: colors.warning, icon: 'hourglass-outline' },
    failed: { color: colors.danger, icon: 'close-circle' },
    draft: { color: colors.muted, icon: 'document-text-outline' },
}

export default function DashboardScreen() {
    const { user } = useAuth()
    const navigation = useNavigation<any>()
    const [data, setData] = useState<any>(null)
    const [refreshing, setRefreshing] = useState(false)
    const [triggering, setTriggering] = useState(false)

    async function load() {
        try {
            const [analytics, posts] = await Promise.all([api.get('/analytics'), api.get('/posts?limit=5')])
            setData({ analytics: analytics.data, posts: posts.data })
        } catch { setData({ error: true }) }
    }

    useEffect(() => { load() }, [])
    async function refresh() { setRefreshing(true); await load(); setRefreshing(false) }
    async function triggerAI() {
        setTriggering(true)
        try { await api.post('/ai/batch'); navigation.navigate('Automation'); setTimeout(load, 2000) }
        catch { Alert.alert('Could not start AI generation', 'Please try again.') }
        finally { setTriggering(false) }
    }

    const analytics = data?.analytics?.totals || {}
    const posts = Array.isArray(data?.posts) ? data.posts : data?.posts?.posts || []
    const firstName = user?.name?.split(' ')[0] || 'there'

    return <Screen title={`Welcome back, ${firstName}`} subtitle="Here is what is happening across your social channels." style={localStyles.screenContent} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />}>
        {!data ? <View style={localStyles.loader}><ActivityIndicator color={colors.primary} size="large" /><Text style={styles.muted}>Loading your workspace...</Text></View> : data.error ? <View style={styles.card}><Text style={styles.body}>Unable to load dashboard data. Check the backend connection.</Text></View> : <>
            <View style={localStyles.hero}>
                <View style={localStyles.heroGlow} />
                <View style={localStyles.heroIcon}><Ionicons name="sparkles-outline" size={23} color="#fff" /></View>
                <Text style={localStyles.heroEyebrow}>SOCIALSYNC WORKSPACE</Text>
                <Text style={localStyles.heroTitle}>Your content, in motion.</Text>
                <Text style={localStyles.heroText}>Keep your channels moving with one focused publishing workspace.</Text>
                <View style={localStyles.heroFooter}><View style={localStyles.liveDot} /><Text style={localStyles.heroFooterText}>Workspace active</Text></View>
            </View>

            <View style={localStyles.sectionHeader}><Text style={styles.heading}>Your overview</Text><Text style={styles.muted}>Live metrics</Text></View>
            <View style={localStyles.statsGrid}>{statConfig.map(stat => <View style={localStyles.statSlot} key={stat.key}><View style={localStyles.statCard}><View style={[localStyles.statIcon, { backgroundColor: stat.background }]}><Ionicons name={stat.icon} size={18} color={stat.color} /></View><Text style={localStyles.statValue}>{analytics[stat.key] ?? 0}</Text><Text style={styles.muted}>{stat.label}</Text><View style={[localStyles.statLine, { backgroundColor: stat.color }]} /></View></View>)}</View>

            <View style={localStyles.actionPanel}><View style={{ flex: 1 }}><Text style={localStyles.actionKicker}>QUICK ACTIONS</Text><Text style={styles.heading}>Ready to publish?</Text><Text style={[styles.muted, { marginTop: 4 }]}>Create a post or let AI prepare the first draft.</Text></View><Pressable style={localStyles.composeButton} onPress={() => navigation.navigate('MainTabs', { screen: 'Composer' })}><Ionicons name="create-outline" size={19} color="#fff" /><Text style={styles.buttonText}>Create post</Text></Pressable><Pressable style={localStyles.aiButton} onPress={triggerAI} disabled={triggering}><Ionicons name={triggering ? 'sync-outline' : 'sparkles-outline'} size={18} color={colors.primary} /><Text style={styles.secondaryButtonText}>{triggering ? 'Generating...' : 'Trigger AI batch'}</Text></Pressable></View>

            <View style={localStyles.sectionHeader}><View><Text style={styles.heading}>Recent posts</Text><Text style={styles.muted}>Your latest activity across channels</Text></View><View style={localStyles.countBadge}><Text style={localStyles.countText}>{Math.min(posts.length, 5)} / 5</Text></View></View>
            {posts.length ? posts.slice(0, 5).map((post: any) => { const status = String(post.status || 'draft').toLowerCase(); const config = statusConfig[status] || statusConfig.draft; return <View style={localStyles.postRow} key={post._id || post.id}><View style={[localStyles.postStatus, { backgroundColor: `${config.color}18` }]}><Ionicons name={config.icon} size={18} color={config.color} /></View><View style={localStyles.postBody}><Text style={styles.body} numberOfLines={2}>{post.content || post.text || 'Untitled post'}</Text><View style={localStyles.postMeta}><Text style={[localStyles.statusText, { color: config.color }]}>{status}</Text>{post.platforms?.length ? <Text style={styles.muted}>{post.platforms.join(' · ')}</Text> : null}<Text style={[styles.muted, { marginLeft: 'auto' }]}>{post.publishedAt || post.scheduledFor ? 'Updated' : 'Created'}</Text></View>{post.lastError ? <Text style={localStyles.errorText} numberOfLines={1}>{post.lastError}</Text> : null}</View></View> }) : <View style={styles.card}><Text style={styles.muted}>No posts yet. Create your first post from Composer.</Text></View>}
        </>}
    </Screen>
}

const localStyles = {
    screenContent: { paddingBottom: 28 },
    loader: { alignItems: 'center' as const, paddingVertical: 80, gap: 12 },
    hero: { backgroundColor: '#173b72', borderRadius: 20, padding: 20, marginBottom: 22, overflow: 'hidden' as const, minHeight: 190 },
    heroGlow: { position: 'absolute' as const, width: 190, height: 190, borderRadius: 95, right: -58, top: -62, borderWidth: 24, borderColor: 'rgba(116, 177, 255, 0.16)' },
    heroIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center' as const, justifyContent: 'center' as const, marginBottom: 18 },
    heroEyebrow: { color: '#a9c9f7', fontSize: 10, fontWeight: '800' as const, letterSpacing: 1.5 },
    heroTitle: { color: '#fff', fontSize: 26, fontWeight: '800' as const, marginTop: 6 },
    heroText: { color: '#d7e6fa', fontSize: 14, lineHeight: 20, marginTop: 7, maxWidth: 270 },
    heroFooter: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 7, marginTop: 18 },
    liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#57d5a5' },
    heroFooterText: { color: '#b8e8d5', fontSize: 12, fontWeight: '700' as const },
    sectionHeader: { flexDirection: 'row' as const, alignItems: 'flex-end' as const, justifyContent: 'space-between' as const, marginBottom: 11 },
    statsGrid: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 10, marginBottom: 12 },
    statSlot: { width: '47%' as const },
    statCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: '#e7ebf2', borderRadius: 15, padding: 14, minHeight: 132, shadowColor: '#1b3155', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
    statIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center' as const, justifyContent: 'center' as const, marginBottom: 10 },
    statValue: { color: colors.text, fontSize: 27, fontWeight: '800' as const },
    statLine: { width: 25, height: 3, borderRadius: 3, marginTop: 11 },
    actionPanel: { backgroundColor: '#eef5ff', borderWidth: 1, borderColor: '#d7e7ff', borderRadius: 17, padding: 15, marginVertical: 12, gap: 9 },
    actionKicker: { color: colors.primary, fontSize: 10, fontWeight: '800' as const, letterSpacing: 1.2, marginBottom: 4 },
    composeButton: { backgroundColor: colors.primary, borderRadius: 10, minHeight: 45, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 7 },
    aiButton: { backgroundColor: '#fff', borderRadius: 10, minHeight: 43, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 7, borderWidth: 1, borderColor: '#cfe0fa' },
    countBadge: { backgroundColor: colors.primarySoft, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 6 },
    countText: { color: colors.primary, fontSize: 11, fontWeight: '800' as const },
    postRow: { flexDirection: 'row' as const, gap: 11, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: '#edf0f4', paddingVertical: 14 },
    postStatus: { width: 36, height: 36, borderRadius: 11, alignItems: 'center' as const, justifyContent: 'center' as const },
    postBody: { flex: 1, minWidth: 0 },
    postMeta: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8, marginTop: 6 },
    statusText: { fontSize: 11, fontWeight: '800' as const, textTransform: 'capitalize' as const },
    errorText: { color: colors.danger, fontSize: 11, marginTop: 5 },
}

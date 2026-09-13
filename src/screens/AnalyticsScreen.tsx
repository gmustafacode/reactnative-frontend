import { useEffect, useState } from 'react'
import { ActivityIndicator, Alert, Image, Platform, Pressable, RefreshControl, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import * as FileSystem from 'expo-file-system/legacy'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { getApiErrorMessage } from '../lib/api'
import { Screen, StatCard } from '../components/Screen'
import api from '../lib/api'
import { colors, styles } from '../theme'

type Period = 'today' | '7d' | '30d' | '90d'
type Tab = 'overview' | 'linkedin' | 'facebook' | 'insights'

const periodLabels: Record<Period, string> = { today: 'Today', '7d': '7 Days', '30d': '30 Days', '90d': '90 Days' }
const formatColors: Record<string, string> = { text: '#3b82f6', image: '#8b5cf6', article: '#f59e0b', document: '#10b981', video: '#ef4444' }

function ChangeBadge({ value }: { value?: number }) {
    if (value === undefined) return null
    if (value === 0) return <Text style={localStyles.noChange}>No change</Text>
    return <Text style={[localStyles.change, { color: value > 0 ? colors.success : colors.danger }]}>{value > 0 ? '↑ +' : '↓ '}{value}%</Text>
}

function MetricCard({ label, value, tone, change }: { label: string; value: number; tone: string; change?: number }) {
    return <View style={styles.card}><View style={localStyles.metricHeader}><Text style={styles.muted}>{label}</Text><View style={[localStyles.metricIcon, { backgroundColor: `${tone}18` }]}><Ionicons name="stats-chart-outline" size={15} color={tone} /></View></View><View style={localStyles.metricValue}><Text style={localStyles.value}>{value}</Text><ChangeBadge value={change} /></View><View style={[localStyles.accent, { backgroundColor: tone }]} /></View>
}

function SimpleBars({ data, valueKey, color }: { data: any[]; valueKey: string; color?: string }) {
    const max = Math.max(...data.map(item => Number(item[valueKey]) || 0), 1)
    return <View style={localStyles.chart}>{data.slice(-12).map((item, index) => <View style={localStyles.barColumn} key={`${item.date || item.name}-${index}`}><View style={localStyles.barTrack}><View style={[localStyles.bar, { height: `${Math.max(((Number(item[valueKey]) || 0) / max) * 100, item[valueKey] ? 5 : 1)}%`, backgroundColor: color || item.fill || colors.primary }]} /></View><Text style={localStyles.axisLabel}>{item.date ? String(item.date).slice(5) : item.name}</Text><Text style={localStyles.barValue}>{item[valueKey]}</Text></View>)}</View>
}

export default function AnalyticsScreen() {
    const [period, setPeriod] = useState<Period>('30d')
    const [tab, setTab] = useState<Tab>('overview')
    const [overview, setOverview] = useState<any>(null)
    const [facebook, setFacebook] = useState<any>(null)
    const [insights, setInsights] = useState<string[]>([])
    const [loading, setLoading] = useState(true)
    const [tabLoading, setTabLoading] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const [exporting, setExporting] = useState(false)
    const [downloaded, setDownloaded] = useState(false)

    async function loadOverview(selectedPeriod = period, isRefresh = false) {
        if (isRefresh) setRefreshing(true); else setLoading(true)
        try { const { data } = await api.get(`/analytics/overview?period=${selectedPeriod}`); setOverview(data) } catch { setOverview({ error: true }) } finally { setLoading(false); setRefreshing(false) }
    }
    useEffect(() => { loadOverview() }, [period])

    async function loadTab(value: Tab) {
        setTab(value)
        if (value !== 'facebook' && value !== 'insights') return
        setTabLoading(true)
        try {
            if (value === 'facebook') { const { data } = await api.get('/analytics/facebook'); setFacebook(data) }
            if (value === 'insights') { const { data } = await api.get('/analytics/insights'); setInsights(data.insights || []) }
        } catch { if (value === 'facebook') setFacebook({ connected: false, metrics: [], posts: [] }); else setInsights([]) } finally { setTabLoading(false) }
    }

    async function exportPdf() {
        setExporting(true)
        try {
            const token = await AsyncStorage.getItem('token')
            if (!FileSystem.cacheDirectory) throw new Error('Mobile storage is unavailable.')
            const filename = `socialsync-analytics-${period}.pdf`
            const temporaryUri = `${FileSystem.cacheDirectory}${filename}`
            const download = await FileSystem.downloadAsync(`${api.defaults.baseURL}/analytics/export/pdf?period=${period}`, temporaryUri, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
            if (Platform.OS === 'android' && FileSystem.StorageAccessFramework) {
                const permission = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync()
                if (!permission.granted) return
                const base64 = await FileSystem.readAsStringAsync(download.uri, { encoding: FileSystem.EncodingType.Base64 })
                const destination = await FileSystem.StorageAccessFramework.createFileAsync(permission.directoryUri, filename, 'application/pdf')
                await FileSystem.writeAsStringAsync(destination, base64, { encoding: FileSystem.EncodingType.Base64 })
                setDownloaded(true)
                Alert.alert('PDF downloaded', `${filename} is now available in your selected Downloads folder.`)
            } else {
                setDownloaded(true)
                Alert.alert('PDF downloaded', `The report is saved on this device at ${download.uri}`)
            }
        } catch (error) {
            Alert.alert('PDF export failed', getApiErrorMessage(error, 'Could not save the analytics report.'))
        } finally { setExporting(false) }
    }

    const totals = overview?.totals || {}
    const chartData = overview?.chartData || []
    const formatData = Object.entries(totals.formatBreakdown || {}).filter(([, value]) => Number(value) > 0).map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value, fill: formatColors[name] || '#94a3b8' }))

    if (loading && !overview) return <Screen title="Analytics"><ActivityIndicator color={colors.primary} /></Screen>
    if (overview?.error) return <Screen title="Analytics"><View style={styles.card}><Text style={styles.body}>Failed to load analytics</Text><Pressable style={[styles.button, { marginTop: 14 }]} onPress={() => loadOverview()}><Text style={styles.buttonText}>Try again</Text></Pressable></View></Screen>

    return <Screen title="Analytics" subtitle="Track your content performance and growth metrics." refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadOverview(period, true)} colors={[colors.primary]} />}>
        <View style={localStyles.headerRow}><Text style={styles.heading}>Analytics</Text><Pressable style={localStyles.exportButton} onPress={exportPdf} disabled={exporting}><Ionicons name={downloaded ? 'checkmark-circle-outline' : 'download-outline'} size={16} color={downloaded ? colors.success : colors.primary} /><Text style={[localStyles.exportText, downloaded && { color: colors.success }]}>{exporting ? 'Downloading...' : downloaded ? 'Downloaded' : 'Export PDF'}</Text></Pressable></View>
        <View style={localStyles.segmentRow}>{(Object.keys(periodLabels) as Period[]).map(value => <Pressable key={value} onPress={() => setPeriod(value)} style={[localStyles.period, period === value && localStyles.periodActive]}><Text style={[localStyles.periodText, period === value && localStyles.periodTextActive]}>{periodLabels[value]}</Text></Pressable>)}</View>
        <View style={localStyles.tabRow}>{([['overview', 'bar-chart-outline', 'Overview'], ['linkedin', 'logo-linkedin', 'LinkedIn'], ['facebook', 'logo-facebook', 'Facebook'], ['insights', 'sparkles-outline', 'AI Insights']] as const).map(([value, icon, label]) => <Pressable key={value} onPress={() => loadTab(value)} style={[localStyles.tab, tab === value && localStyles.tabActive]}><Ionicons name={icon as any} size={15} color={tab === value ? colors.primary : colors.muted} /><Text style={[localStyles.tabText, tab === value && localStyles.tabTextActive]}>{label}</Text></Pressable>)}</View>
        {tabLoading ? <View style={localStyles.loading}><ActivityIndicator color={colors.primary} /></View> : tab === 'overview' ? <>
            <View style={localStyles.grid}><MetricCard label="Total Posts" value={totals.totalPosts ?? 0} tone="#3b82f6" change={totals.comparisons?.totalPosts?.pctChange} /><MetricCard label="Published" value={totals.published ?? 0} tone="#22c55e" change={totals.comparisons?.published?.pctChange} /><MetricCard label="Scheduled" value={totals.scheduled ?? 0} tone="#eab308" /><MetricCard label="Queued" value={totals.queued ?? 0} tone="#8b5cf6" /></View>
            <View style={styles.card}><Text style={styles.heading}>Post Activity Over Time</Text><Text style={[styles.muted, localStyles.description]}>Daily posts created vs published ({periodLabels[period]})</Text><SimpleBars data={chartData} valueKey="posts" /></View>
            <View style={styles.card}><Text style={styles.heading}>Posts by Format</Text><Text style={[styles.muted, localStyles.description]}>Content type distribution for the selected period</Text>{formatData.length ? <SimpleBars data={formatData} valueKey="value" /> : <Text style={styles.muted}>No format data available.</Text>}</View>
        </> : tab === 'linkedin' ? <>
            <View style={localStyles.grid}><MetricCard label="Total Posts" value={totals.totalPosts ?? 0} tone="#3b82f6" /><MetricCard label="Published" value={totals.published ?? 0} tone="#22c55e" /><MetricCard label="Scheduled" value={totals.scheduled ?? 0} tone="#eab308" /><MetricCard label="Queued" value={totals.queued ?? 0} tone="#8b5cf6" /></View>
            <View style={styles.card}><Text style={styles.heading}><Ionicons name="logo-linkedin" size={18} color="#0077b5" /> LinkedIn Performance</Text><Text style={[styles.muted, localStyles.description]}>Post activity from your connected LinkedIn account</Text><SimpleBars data={chartData} valueKey="published" color="#0077b5" /></View>
        </> : tab === 'insights' ? <View style={styles.card}><Text style={styles.heading}>AI Insights</Text><Text style={[styles.muted, localStyles.description]}>Actionable recommendations from your content performance</Text>{insights.length ? insights.map((insight, index) => <View style={localStyles.insight} key={`${insight}-${index}`}><Ionicons name="bulb-outline" size={18} color={colors.warning} /><Text style={[styles.body, { flex: 1 }]}>{insight}</Text></View>) : <Text style={styles.muted}>No AI insights available yet.</Text>}</View> : <FacebookPanel data={facebook} />}
    </Screen>
}

function FacebookPanel({ data }: { data: any }) {
    if (!data?.connected) return <View style={styles.card}><Ionicons name="logo-facebook" size={42} color={colors.muted} /><Text style={[styles.heading, { marginTop: 12 }]}>Facebook Not Connected</Text><Text style={[styles.muted, { marginTop: 6 }]}>Connect your Facebook account from the Connect page to view Page Insights and engagement metrics.</Text></View>
    if (!data.hasPages) return <View style={styles.card}><Ionicons name="warning-outline" size={42} color={colors.warning} /><Text style={[styles.heading, { marginTop: 12 }]}>No Facebook Pages Found</Text><Text style={[styles.muted, { marginTop: 6 }]}>{data.message || 'Create a Facebook Page and sync it from the Connect page to view Page Insights here.'}</Text></View>
    const summary = data.summary || {}
    return <><View style={localStyles.grid}><MetricCard label="Live Posts" value={summary.totalPublishedPosts ?? data.posts?.length ?? 0} tone="#3b82f6" /><MetricCard label="Total Reactions" value={summary.totalReactions ?? 0} tone="#6366f1" /><MetricCard label="Total Comments" value={summary.totalComments ?? 0} tone="#22c55e" /><MetricCard label="Total Engagement" value={summary.totalEngagement ?? 0} tone="#8b5cf6" /></View><View style={styles.card}>{data.pageInfo?.picture ? <Image source={{ uri: data.pageInfo.picture }} style={localStyles.pageImage} /> : null}<Text style={styles.heading}><Ionicons name="logo-facebook" size={18} color="#1877f2" /> Live Post-by-Post Analytics</Text><Text style={[styles.muted, localStyles.description]}>Real-time engagement, reactions, and comments for every post on "{data.pageName}"</Text><Text style={localStyles.postCount}>{data.posts?.length || 0} Posts Analyzed</Text>{data.posts?.length ? data.posts.map((post: any) => <View style={localStyles.post} key={post.id}>{post.imageUrl ? <Image source={{ uri: post.imageUrl }} style={localStyles.postImage} /> : <View style={localStyles.postIcon}><Ionicons name="document-text-outline" size={22} color={colors.primary} /></View>}<View style={{ flex: 1 }}><Text style={styles.body} numberOfLines={2}>{post.message || post.title || 'Post update'}</Text><Text style={styles.muted}>{new Date(post.createdTime).toLocaleString()} · {post.type}</Text><Text style={localStyles.metrics}>Likes {post.reactions}  ·  Comments {post.comments}  ·  Shares {post.shares}</Text></View></View>) : <Text style={[styles.muted, { marginTop: 18 }]}>No posts found on this Facebook Page yet.</Text>}</View></>
}

const localStyles = {
    headerRow: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, marginBottom: 12 },
    exportButton: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 5, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
    exportText: { color: colors.primary, fontWeight: '700' as const, fontSize: 12 },
    segmentRow: { flexDirection: 'row' as const, gap: 7, marginBottom: 12 },
    period: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
    periodActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    periodText: { color: colors.muted, fontSize: 12 },
    periodTextActive: { color: '#fff', fontWeight: '700' as const },
    tabRow: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 7, marginBottom: 14 },
    tab: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 5, borderColor: colors.border, borderWidth: 1, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 8 },
    tabActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
    tabText: { color: colors.muted, fontSize: 12 },
    tabTextActive: { color: colors.primary, fontWeight: '700' as const },
    grid: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 10, marginBottom: 4 },
    metricHeader: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const },
    metricIcon: { width: 28, height: 28, borderRadius: 8, alignItems: 'center' as const, justifyContent: 'center' as const },
    metricValue: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 7, marginTop: 8 },
    value: { color: colors.text, fontSize: 25, fontWeight: '700' as const },
    change: { fontSize: 10, fontWeight: '700' as const },
    noChange: { color: colors.muted, fontSize: 10 },
    accent: { height: 3, width: 28, borderRadius: 3, marginTop: 10 },
    description: { marginTop: 5, marginBottom: 14 },
    chart: { height: 170, flexDirection: 'row' as const, alignItems: 'flex-end' as const, gap: 5, borderBottomWidth: 1, borderBottomColor: colors.border, paddingTop: 12 },
    barColumn: { flex: 1, height: '100%' as any, alignItems: 'center' as const, justifyContent: 'flex-end' as const, minWidth: 18 },
    barTrack: { height: 125, width: '100%' as any, justifyContent: 'flex-end' as const, alignItems: 'center' as const },
    bar: { width: '70%' as any, minHeight: 1, borderRadius: 3 },
    axisLabel: { color: colors.muted, fontSize: 8, marginTop: 4 },
    barValue: { color: colors.text, fontSize: 9 },
    loading: { paddingVertical: 40 },
    insight: { flexDirection: 'row' as const, gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
    pageImage: { width: 52, height: 52, borderRadius: 26, marginBottom: 12 },
    postCount: { color: colors.primary, fontSize: 12, fontWeight: '700' as const, marginBottom: 10 },
    post: { flexDirection: 'row' as const, gap: 10, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border },
    postImage: { width: 52, height: 52, borderRadius: 8 },
    postIcon: { width: 52, height: 52, borderRadius: 8, backgroundColor: colors.primarySoft, alignItems: 'center' as const, justifyContent: 'center' as const },
    metrics: { color: colors.primary, fontSize: 11, fontWeight: '700' as const, marginTop: 5 },
}

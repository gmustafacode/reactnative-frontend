import { useEffect, useState } from 'react'
import { ActivityIndicator, Alert, Pressable, RefreshControl, Text, View } from 'react-native'
import { Screen } from '../components/Screen'
import api from '../lib/api'
import { colors, styles } from '../theme'

const statuses = ['all', 'published', 'queue', 'scheduled']
const formats = ['all', 'text', 'image', 'article', 'document', 'video']
const publishableStatuses = ['queued', 'pending', 'approved', 'draft', 'scheduled']

export default function QueueScreen() {
    const [posts, setPosts] = useState<any[]>([])
    const [tab, setTab] = useState('all')
    const [format, setFormat] = useState('all')
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [busy, setBusy] = useState<string | null>(null)

    async function load(isRefresh = false) {
        if (isRefresh) setRefreshing(true); else setLoading(true)
        try {
            const [all, queued] = await Promise.all([api.get('/posts?limit=100'), api.get('/posts/queue')])
            const values = [...(all.data?.posts || []), ...(all.data?.scheduledPosts || []), ...(Array.isArray(queued.data) ? queued.data : [])]
            setPosts(Array.from(new Map(values.map((post: any) => [post._id, post])).values()))
        } catch { Alert.alert('Could not load posts', 'Please try again.') } finally { setLoading(false); setRefreshing(false) }
    }

    useEffect(() => { load() }, [])

    async function action(id: string, type: 'approve' | 'reject' | 'publish' | 'retry' | 'delete') {
        setBusy(id)
        try {
            if (type === 'delete') await api.delete(`/posts/${id}`)
            else if (type === 'publish' || type === 'retry') await api.post(`/posts/${id}/${type}`)
            else await api.put(`/posts/queue/${id}/${type}`)
            await load()
        } catch (error: any) {
            Alert.alert(type === 'publish' ? 'Publishing failed' : 'Action failed', error.response?.data?.message || 'Please try again.')
        } finally { setBusy(null) }
    }

    const filtered = posts.filter(post => {
        const status = post.status || 'draft'
        const type = (post.postType || 'text').toLowerCase()
        const statusMatches = tab === 'all' || (tab === 'published' && status === 'published') || (tab === 'queue' && ['queued', 'pending', 'approved'].includes(status)) || (tab === 'scheduled' && status === 'scheduled')
        return statusMatches && (format === 'all' || type === format)
    })

    return <Screen title="Post management" subtitle="Manage and track all types of posts across your connected platforms." refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} colors={[colors.primary]} />}>
        <View style={localStyles.filterRow}>{statuses.map(value => <Pressable key={value} onPress={() => setTab(value)} style={[localStyles.filter, tab === value && localStyles.filterActive]}><Text style={[localStyles.filterText, tab === value && localStyles.filterTextActive]}>{value === 'queue' ? 'Queue' : value === 'all' ? 'All posts' : value[0].toUpperCase() + value.slice(1)}</Text></Pressable>)}</View>
        <View style={localStyles.filterRow}>{formats.map(value => <Pressable key={value} onPress={() => setFormat(value)} style={[localStyles.format, format === value && localStyles.formatActive]}><Text style={[styles.muted, { textTransform: 'capitalize' }]}>{value === 'all' ? 'All formats' : value}</Text></Pressable>)}</View>
        {loading ? <ActivityIndicator color={colors.primary} /> : filtered.length === 0 ? <View style={styles.card}><Text style={styles.heading}>No posts found</Text><Text style={[styles.muted, { marginTop: 6 }]}>{format !== 'all' ? `No ${format} posts match this view.` : 'Create your first post using the Content Composer.'}</Text></View> : filtered.map(post => {
            const id = post._id
            const status = post.status || 'draft'
            const isBusy = busy === id
            return <View style={styles.card} key={id}>
                <View style={localStyles.statusRow}><Text style={localStyles.formatBadge}>{(post.postType || 'TEXT').toString().toUpperCase()}</Text><Text style={[localStyles.status, { color: status === 'published' ? colors.success : status === 'failed' ? colors.danger : colors.primary }]}>{status}</Text></View>
                <Text style={styles.body} numberOfLines={4}>{post.content || 'Untitled post'}</Text>
                <Text style={[styles.muted, { marginTop: 6 }]}>{post.platforms?.length ? post.platforms.join(', ') : post.platform || 'LinkedIn'}</Text>
                {post.lastError ? <Text style={localStyles.error}>{post.lastError}</Text> : null}
                <View style={localStyles.actions}>
                    {['queued', 'pending'].includes(status) ? <Pressable onPress={() => action(id, 'approve')} disabled={isBusy}><Text style={localStyles.approve}>{isBusy ? 'Working...' : 'Approve'}</Text></Pressable> : null}
                    {['queued', 'pending', 'approved'].includes(status) ? <Pressable onPress={() => action(id, 'reject')} disabled={isBusy}><Text style={localStyles.reject}>Reject</Text></Pressable> : null}
                    {publishableStatuses.includes(status) ? <Pressable onPress={() => action(id, 'publish')} disabled={isBusy} style={localStyles.publish}><Text style={styles.buttonText}>{isBusy ? 'Publishing...' : 'Publish Now'}</Text></Pressable> : null}
                    {status === 'failed' ? <Pressable onPress={() => action(id, 'retry')} disabled={isBusy}><Text style={localStyles.retry}>Retry</Text></Pressable> : null}
                    <Pressable onPress={() => action(id, 'delete')} disabled={isBusy}><Text style={localStyles.delete}>Delete</Text></Pressable>
                </View>
            </View>
        })}
    </Screen>
}

const localStyles = {
    filterRow: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 7, marginBottom: 10 },
    filter: { backgroundColor: colors.primarySoft, borderRadius: 8, paddingHorizontal: 11, paddingVertical: 8 },
    filterActive: { backgroundColor: colors.primary },
    filterText: { color: colors.primary, fontSize: 12, fontWeight: '600' as const },
    filterTextActive: { color: '#fff' },
    format: { borderColor: colors.border, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7 },
    formatActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
    statusRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8, marginBottom: 9 },
    formatBadge: { color: colors.muted, fontSize: 11, fontWeight: '700' as const },
    status: { fontSize: 12, fontWeight: '700' as const, textTransform: 'capitalize' as const },
    actions: { flexDirection: 'row' as const, alignItems: 'center' as const, flexWrap: 'wrap' as const, gap: 12, borderTopWidth: 1, borderTopColor: colors.border, marginTop: 12, paddingTop: 12 },
    approve: { color: colors.success, fontWeight: '700' as const },
    reject: { color: colors.danger, fontWeight: '700' as const },
    publish: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 11, paddingVertical: 8 },
    retry: { color: colors.warning, fontWeight: '700' as const },
    delete: { color: colors.muted, fontWeight: '700' as const },
    error: { color: colors.danger, fontSize: 12, marginTop: 8 },
}

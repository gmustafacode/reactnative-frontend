import { PropsWithChildren, useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from '@react-navigation/native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors, styles } from '../theme'
import { useAuth } from '../context/AuthContext'
import api from '../lib/api'

const sections = [
    { label: 'Insights', items: [{ label: 'Analytics', screen: 'Analytics', icon: 'analytics-outline' as const }, { label: 'Calendar', screen: 'Calendar', icon: 'calendar-outline' as const }] },
    { label: 'Content', items: [{ label: 'Queue & History', screen: 'Queue', icon: 'list-outline' as const }] },
    { label: 'Automation', items: [{ label: 'Automation', screen: 'Automation', icon: 'flash-outline' as const }] },
]

export default function MobileDrawer({ children }: PropsWithChildren) {
    const [open, setOpen] = useState(false)
    const [limits, setLimits] = useState<any>(null)
    const { user, logout } = useAuth()
    const navigation = useNavigation<any>()
    function loadLimits() { api.get('/user/limits').then(({ data }) => setLimits(data)).catch(() => { }) }
    useEffect(() => { loadLimits() }, [])
    function go(screen: string) {
        setOpen(false)
        if (['Dashboard', 'Composer', 'Connect', 'Settings'].includes(screen)) navigation.navigate('MainTabs', { screen })
        else navigation.navigate(screen)
    }
    return <SafeAreaView style={localStyles.root} edges={['top', 'bottom']}><View style={localStyles.header}><Pressable accessibilityLabel="Open navigation" onPress={() => setOpen(true)} style={localStyles.menuButton}><Ionicons name="menu-outline" size={26} color={colors.text} /></Pressable><View style={localStyles.brandMark}><Text style={localStyles.brandMarkText}>S</Text></View><Text style={localStyles.brand}>SocialSync</Text></View><View style={localStyles.content}>{children}</View>{open ? <View style={localStyles.overlay}><Pressable style={localStyles.backdrop} onPress={() => setOpen(false)} /><View style={localStyles.drawer}><View style={localStyles.drawerHeader}><View style={localStyles.brandMark}><Text style={localStyles.brandMarkText}>S</Text></View><Text style={localStyles.brand}>SocialSync</Text><Pressable accessibilityLabel="Close navigation" onPress={() => setOpen(false)} style={localStyles.close}><Ionicons name="close" size={25} color={colors.muted} /></Pressable></View><View style={localStyles.profile}><Text style={localStyles.profileName}>{user?.name || 'User'}</Text><Text style={localStyles.profileEmail}>{user?.email || ''}</Text></View>{sections.map((section) => <View key={section.label} style={localStyles.section}><Text style={localStyles.sectionLabel}>{section.label}</Text>{section.items.map((item) => <Pressable key={item.screen} onPress={() => go(item.screen)} style={localStyles.item}><Ionicons name={item.icon} size={20} color={colors.muted} /><Text style={localStyles.itemText}>{item.label}</Text></Pressable>)}</View>)}{limits ? <View style={localStyles.quota}><Text style={localStyles.sectionLabel}>Daily quota</Text><Text style={localStyles.quotaText}>Posts {limits.postsToday ?? 0}/{limits.postsLimit ?? 0}</Text><Text style={localStyles.quotaText}>AI calls {limits.aiCallsToday ?? 0}/{limits.aiCallsLimit ?? 0}</Text></View> : null}<Pressable onPress={logout} style={localStyles.logout}><Ionicons name="log-out-outline" size={20} color={colors.danger} /><Text style={localStyles.logoutText}>Log out</Text></Pressable></View></View> : null}</SafeAreaView>
}

const localStyles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    header: { height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
    menuButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
    menuIcon: { color: colors.text, fontSize: 23 },
    brandMark: { width: 30, height: 30, borderRadius: 8, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
    brandMarkText: { color: '#fff', fontWeight: '800', fontSize: 17 },
    brand: { color: colors.text, fontWeight: '800', fontSize: 18 },
    content: { flex: 1 },
    overlay: { ...StyleSheet.absoluteFill, zIndex: 20, flexDirection: 'row' },
    backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(15, 23, 42, 0.45)' },
    drawer: { width: 292, backgroundColor: colors.surface, paddingHorizontal: 16, paddingTop: 10, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, elevation: 8 },
    drawerHeader: { height: 54, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: colors.border, marginBottom: 14 },
    close: { marginLeft: 'auto', width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
    closeText: { color: colors.muted, fontSize: 28, lineHeight: 28 },
    section: { marginBottom: 18 },
    sectionLabel: { color: colors.muted, fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 5 },
    item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 8, paddingHorizontal: 12 },
    itemText: { color: colors.text, fontSize: 15, fontWeight: '600' },
    profile: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border, marginBottom: 14 },
    profileName: { color: colors.text, fontWeight: '700', fontSize: 15 },
    profileEmail: { color: colors.muted, fontSize: 12, marginTop: 3 },
    quota: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, marginTop: 2 },
    quotaText: { color: colors.muted, fontSize: 12, marginTop: 5 },
    logout: { marginTop: 18, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
    logoutText: { color: colors.danger, fontWeight: '700', fontSize: 15 },
})

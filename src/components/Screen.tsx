import { PropsWithChildren, ReactElement } from 'react'
import { RefreshControlProps, ScrollView, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native'
import { colors, styles } from '../theme'

export function Screen({ children, title, subtitle, style, refreshControl }: PropsWithChildren<{ title?: string; subtitle?: string; style?: StyleProp<ViewStyle>; refreshControl?: ReactElement<RefreshControlProps> }>) {
    return (
        <ScrollView style={styles.screen} contentContainerStyle={[styles.content, style]} keyboardShouldPersistTaps="handled" refreshControl={refreshControl}>
            {title ? <Text style={styles.title}>{title}</Text> : null}
            {subtitle ? <Text style={[styles.muted, localStyles.subtitle]}>{subtitle}</Text> : null}
            {children}
        </ScrollView>
    )
}

export function SectionTitle({ children }: PropsWithChildren) {
    return <Text style={localStyles.sectionTitle}>{children}</Text>
}

export function StatCard({ label, value, tone = colors.primary }: { label: string; value: string | number; tone?: string }) {
    return <View style={styles.card}><Text style={localStyles.statValue}>{value}</Text><Text style={styles.muted}>{label}</Text><View style={[localStyles.accent, { backgroundColor: tone }]} /></View>
}

const localStyles = StyleSheet.create({
    subtitle: { marginTop: 5, marginBottom: 22 },
    sectionTitle: { color: colors.text, fontSize: 16, fontWeight: '700', marginTop: 8, marginBottom: 10 },
    statValue: { color: colors.text, fontSize: 27, fontWeight: '700' },
    accent: { height: 3, borderRadius: 3, marginTop: 12, width: 30 },
})

import { Platform, StyleSheet } from 'react-native'

export const colors = {
    primary: '#2563eb',
    primarySoft: '#eff6ff',
    background: '#f7f8fa',
    surface: '#ffffff',
    text: '#172033',
    muted: '#667085',
    border: '#e5e7eb',
    success: '#0f9d75',
    danger: '#d64545',
    warning: '#c77b16',
}

export const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { padding: 20, paddingBottom: 36 },
    card: { backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 14 },
    title: { color: colors.text, fontSize: 25, fontWeight: '700' },
    heading: { color: colors.text, fontSize: 18, fontWeight: '700' },
    body: { color: colors.text, fontSize: 15, lineHeight: 22 },
    muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
    input: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: Platform.OS === 'ios' ? 13 : 10, color: colors.text, fontSize: 16 },
    button: { backgroundColor: colors.primary, borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
    buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
    secondaryButton: { backgroundColor: colors.primarySoft, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
    secondaryButtonText: { color: colors.primary, fontSize: 15, fontWeight: '700' },
})

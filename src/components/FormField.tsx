import { Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, styles } from '../theme'

export function FormField({ label, ...props }: TextInputProps & { label: string }) {
    return <View style={{ marginBottom: 14 }}><Text style={[styles.body, { fontWeight: '600', marginBottom: 7 }]}>{label}</Text><TextInput {...props} placeholderTextColor={colors.muted} style={styles.input} /></View>
}

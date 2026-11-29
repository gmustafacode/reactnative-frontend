import { Pressable, Text, View, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, styles } from '../theme';

type Props = {
    provider: 'google' | 'github';
    onPress: () => void;
    loading?: boolean;
    label?: string;
};

export function OAuthButton({ provider, onPress, loading, label }: Props) {
    const config = provider === 'google'
        ? { bg: '#fff', border: colors.border, textColor: colors.text, iconName: 'logo-google' as const, iconColor: '#4285F4', defaultLabel: 'Continue with Google' }
        : { bg: '#24292e', border: '#24292e', textColor: '#fff', iconName: 'logo-github' as const, iconColor: '#fff', defaultLabel: 'Continue with GitHub' };

    return (
        <Pressable
            style={[
                styles.button,
                { backgroundColor: config.bg, borderWidth: 1, borderColor: config.border },
                loading && { opacity: 0.7 }
            ]}
            onPress={onPress}
            disabled={loading}
            android_ripple={{ color: colors.primary }}
        >
            {loading ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <ActivityIndicator color={provider === 'google' ? colors.primary : '#fff'} size="small" />
                    <Text style={{ ...styles.buttonText, color: config.textColor }}>{label || 'Connecting...'}</Text>
                </View>
            ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Ionicons name={config.iconName} size={22} color={config.iconColor} />
                    <Text style={{ ...styles.buttonText, color: config.textColor }}>{label || config.defaultLabel}</Text>
                </View>
            )}
        </Pressable>
    );
}
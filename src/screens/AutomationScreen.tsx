import { useEffect, useMemo, useState } from 'react'
import { Alert, Pressable, Switch, Text, TextInput, View } from 'react-native'
import { Platform } from 'react-native'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
import { Screen } from '../components/Screen'
import api from '../lib/api'
import { colors, styles } from '../theme'

type Mode = 'Manual' | 'Semi-Auto' | 'Full Auto'
type Trigger = { day: string; time: string }
type Account = { _id: string; platform: string; platformUsername?: string; name?: string }

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const platforms = ['linkedin', 'facebook', 'instagram']
const tones = ['Professional', 'Educational', 'Friendly', 'Technical', 'Authoritative', 'Conversational', 'Storytelling']
const goals = ['Education', 'Engagement', 'Growth', 'Lead Generation', 'Brand Awareness', 'Traffic', 'Sales', 'Community Building']
const contentTypes = ['Text', 'Image + Text', 'Carousel', 'Educational', 'News/Trend', 'Tips', 'Tutorial', 'Case Study', 'Question']
const mediaOptions = [{ value: 'text_only', label: 'Text only' }, { value: 'prefer_image', label: 'Prefer image' }, { value: 'require_image', label: 'Require image' }, { value: 'ai_selected', label: 'AI-selected' }]

function getTimeZone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' } catch { return 'UTC' }
}
function splitList(value: string) { return value.split(',').map(item => item.trim()).filter(Boolean) }

export default function AutomationScreen() {
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [accounts, setAccounts] = useState<Account[]>([])
    const [mode, setMode] = useState<Mode>('Semi-Auto')
    const [triggers, setTriggers] = useState<Trigger[]>([{ day: 'Monday', time: '09:00' }])
    const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10))
    const [endDate, setEndDate] = useState('')
    const [timezone, setTimezone] = useState(getTimeZone())
    const [frequency, setFrequency] = useState('custom')
    const [preferredPlatforms, setPreferredPlatforms] = useState<string[]>([])
    const [selectedAccountIds, setSelectedAccountIds] = useState<string[]>([])
    const [industryNiche, setIndustryNiche] = useState('')
    const [brandName, setBrandName] = useState('')
    const [audienceType, setAudienceType] = useState('')
    const [contentGoals, setContentGoals] = useState<string[]>([])
    const [contentTone, setContentTone] = useState('Professional')
    const [preferredContentTypes, setPreferredContentTypes] = useState<string[]>([])
    const [mediaPreference, setMediaPreference] = useState('ai_selected')
    const [topicPreferences, setTopicPreferences] = useState('')
    const [excludedTopics, setExcludedTopics] = useState('')
    const [datePickerTarget, setDatePickerTarget] = useState<'start' | 'end' | null>(null)

    useEffect(() => {
        Promise.all([api.get('/preferences'), api.get('/social/accounts')]).then(([preferenceResponse, accountResponse]) => {
            const prefs = preferenceResponse.data.preferences || preferenceResponse.data
            const schedule = Array.isArray(prefs.postingSchedule) ? { triggers: prefs.postingSchedule } : (prefs.postingSchedule || {})
            setMode(prefs.automationLevel || 'Semi-Auto')
            setTriggers(schedule.triggers?.length ? schedule.triggers : [{ day: 'Monday', time: '09:00' }])
            setStartDate(schedule.startDate || prefs.scheduleStartDate || new Date().toISOString().slice(0, 10))
            setEndDate(schedule.endDate || prefs.scheduleEndDate || '')
            setFrequency(schedule.frequency || prefs.postingFrequency || 'custom')
            if (prefs.timezone && (prefs.timezone !== 'UTC' || prefs.timezoneConfigured)) setTimezone(prefs.timezone)
            setPreferredPlatforms(prefs.preferredPlatforms || [])
            setSelectedAccountIds(prefs.selectedAccountIds || [])
            setIndustryNiche(prefs.industryNiche || '')
            setBrandName(prefs.brandName || '')
            setAudienceType(prefs.audienceType || '')
            setContentGoals(Array.isArray(prefs.contentGoals) ? prefs.contentGoals : prefs.contentGoals ? splitList(prefs.contentGoals) : [])
            setContentTone(prefs.contentTone || 'Professional')
            setPreferredContentTypes(prefs.preferredContentTypes || [])
            setMediaPreference(prefs.mediaPreference || 'ai_selected')
            setTopicPreferences((prefs.topicPreferences || []).join(', '))
            setExcludedTopics((prefs.excludedTopics || []).join(', '))
            setAccounts(Array.isArray(accountResponse.data) ? accountResponse.data : [])
        }).catch(() => Alert.alert('Could not load automation', 'Please try again.')).finally(() => setLoading(false))
    }, [])

    const visibleAccounts = useMemo(() => accounts.filter(account => preferredPlatforms.includes(account.platform)), [accounts, preferredPlatforms])
    const postCount = triggers.length * new Set(triggers.map(trigger => trigger.day)).size
    function toggle(list: string[], value: string, setter: (value: string[]) => void) { setter(list.includes(value) ? list.filter(item => item !== value) : [...list, value]) }
    function updateTrigger(index: number, value: Partial<Trigger>) { setTriggers(current => current.map((trigger, itemIndex) => itemIndex === index ? { ...trigger, ...value } : trigger)) }
    function addTrigger() { setTriggers(current => [...current, { day: days.find(day => !current.some(trigger => trigger.day === day)) || 'Monday', time: '09:00' }]) }
    function removeTrigger(index: number) { if (triggers.length > 1) setTriggers(current => current.filter((_, itemIndex) => itemIndex !== index)) }
    function dateValue(value: string) { const parsed = value ? new Date(`${value}T00:00:00`) : new Date(); return Number.isNaN(parsed.getTime()) ? new Date() : parsed }
    function formatDate(value: Date) { const pad = (item: number) => String(item).padStart(2, '0'); return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}` }
    function handleDateChange(event: DateTimePickerEvent, value?: Date) {
        if (event.type === 'dismissed' || !value || !datePickerTarget) { setDatePickerTarget(null); return }
        if (datePickerTarget === 'start') setStartDate(formatDate(value)); else setEndDate(formatDate(value))
        if (Platform.OS === 'android') setDatePickerTarget(null)
    }

    async function save() {
        if (!triggers.length || !triggers.every(trigger => days.includes(trigger.day) && /^([01]\d|2[0-3]):[0-5]\d$/.test(trigger.time))) return Alert.alert('Invalid trigger', 'Use a valid day and time for every trigger, for example Monday at 09:00.')
        if (!timezone || (timezone !== 'UTC' && !timezone.includes('/'))) return Alert.alert('Invalid timezone', 'Use an IANA timezone such as Asia/Karachi or America/New_York.')
        if (endDate && endDate < startDate) return Alert.alert('Invalid dates', 'End date cannot be before start date.')
        if (mode === 'Full Auto' && !preferredPlatforms.length) return Alert.alert('Choose a platform', 'Full Auto needs at least one platform.')
        setSaving(true)
        try {
            await api.put('/preferences', { automationLevel: mode, postingSchedule: { triggers, startDate, endDate: endDate || null, frequency }, scheduleStartDate: startDate, scheduleEndDate: endDate || null, postingFrequency: frequency, timezone, preferredPlatforms, selectedAccountIds, industryNiche, brandName, audienceType, contentGoals, contentTone, preferredContentTypes, mediaPreference, timezoneConfigured: true, topicPreferences: splitList(topicPreferences), excludedTopics: splitList(excludedTopics) })
            Alert.alert('Saved', 'Automation saved successfully.')
        } catch (error: any) { Alert.alert('Could not save automation', error.response?.data?.message || 'Please try again.') } finally { setSaving(false) }
    }

    if (loading) return <Screen title="Automation"><Text style={styles.muted}>Loading automation settings...</Text></Screen>

    return <Screen title="Automation control center" subtitle="Set the rules once. Fresh research and publishing will follow each trigger.">
        <Pressable style={styles.button} onPress={save} disabled={saving}><Text style={styles.buttonText}>{saving ? 'Saving...' : 'Save automation'}</Text></Pressable>
        <View style={styles.card}><Text style={styles.heading}>Automation mode</Text><Text style={localStyles.description}>Choose how much control the AI has after generating content.</Text>{(['Manual', 'Semi-Auto', 'Full Auto'] as Mode[]).map(item => <Pressable key={item} onPress={() => setMode(item)} style={[localStyles.option, mode === item && localStyles.optionActive]}><View style={localStyles.row}><View style={[localStyles.radio, mode === item && localStyles.radioActive]} /><Text style={styles.body}>{item}</Text></View><Text style={styles.muted}>{item === 'Manual' ? 'Generate assistance only.' : item === 'Semi-Auto' ? 'Generate into the review queue.' : 'Generate, validate and publish automatically.'}</Text></Pressable>)}</View>

        <View style={styles.card}><Text style={styles.heading}>Schedule</Text><Text style={localStyles.description}>{postCount || 0} trigger slots configured in {timezone}.</Text><Text style={localStyles.label}>Active days</Text>{days.map(day => { const active = triggers.some(trigger => trigger.day === day); return <View key={day} style={localStyles.row}><Text style={styles.body}>{day}</Text><Switch value={active} onValueChange={value => value ? setTriggers(current => [...current, { day, time: '09:00' }]) : setTriggers(current => current.filter(trigger => trigger.day !== day))} trackColor={{ true: colors.primary }} /></View> })}<Text style={localStyles.label}>Posting times</Text>{triggers.map((trigger, index) => <View key={`${trigger.day}-${index}`} style={localStyles.triggerRow}><TextInput value={trigger.day} onChangeText={day => updateTrigger(index, { day })} placeholder="Monday" placeholderTextColor={colors.muted} style={[styles.input, localStyles.dayInput]} /><TextInput value={trigger.time} onChangeText={time => updateTrigger(index, { time })} placeholder="09:00" placeholderTextColor={colors.muted} keyboardType="numbers-and-punctuation" style={[styles.input, localStyles.timeInput]} /><Pressable onPress={() => removeTrigger(index)} disabled={triggers.length === 1} style={[localStyles.removeButton, { opacity: triggers.length === 1 ? 0.4 : 1 }]}><Text style={localStyles.removeText}>Remove</Text></Pressable></View>)}<Pressable style={[styles.secondaryButton, { marginTop: 10 }]} onPress={addTrigger}><Text style={styles.secondaryButtonText}>+ Add trigger time</Text></Pressable><Text style={localStyles.label}>Frequency</Text><TextInput value={frequency} onChangeText={setFrequency} placeholder="custom" placeholderTextColor={colors.muted} style={styles.input} /><Text style={localStyles.hint}>Use once_daily, twice_daily, multiple_daily, or custom.</Text><Text style={localStyles.label}>Start date</Text><Pressable style={localStyles.dateButton} onPress={() => setDatePickerTarget('start')}><Text style={styles.body}>{startDate || 'Choose start date'}</Text></Pressable><Text style={localStyles.label}>End date</Text><Pressable style={localStyles.dateButton} onPress={() => setDatePickerTarget('end')}><Text style={styles.body}>{endDate || 'Choose end date (optional)'}</Text></Pressable>{datePickerTarget ? <DateTimePicker value={dateValue(datePickerTarget === 'start' ? startDate : endDate)} mode="date" onChange={handleDateChange} minimumDate={datePickerTarget === 'end' ? dateValue(startDate) : new Date()} /> : null}<Text style={localStyles.label}>Timezone</Text><TextInput value={timezone} onChangeText={setTimezone} placeholder="Asia/Karachi" placeholderTextColor={colors.muted} style={styles.input} /></View>

        <View style={styles.card}><Text style={styles.heading}>Platforms and accounts</Text><Text style={localStyles.description}>Only active selected accounts receive Full Auto posts.</Text><View style={localStyles.wrap}>{platforms.map(platform => <Pressable key={platform} onPress={() => toggle(preferredPlatforms, platform, setPreferredPlatforms)} style={[localStyles.chip, preferredPlatforms.includes(platform) && localStyles.chipActive]}><Text style={preferredPlatforms.includes(platform) ? styles.buttonText : styles.secondaryButtonText}>{platform}</Text></Pressable>)}</View>{visibleAccounts.map(account => <Pressable key={account._id} onPress={() => toggle(selectedAccountIds, account._id, setSelectedAccountIds)} style={localStyles.account}><View style={[localStyles.radio, selectedAccountIds.includes(account._id) && localStyles.radioActive]} /><Text style={styles.body}>{account.name || account.platformUsername || account._id}</Text><Text style={[styles.muted, { marginLeft: 'auto' }]}>{account.platform}</Text></Pressable>)}</View>

        <View style={styles.card}><Text style={styles.heading}>AI content preferences</Text><Text style={localStyles.label}>Industry or niche</Text><TextInput value={industryNiche} onChangeText={setIndustryNiche} placeholder="Software development" placeholderTextColor={colors.muted} style={styles.input} /><Text style={localStyles.label}>Brand name (optional)</Text><TextInput value={brandName} onChangeText={setBrandName} placeholder="Your brand" placeholderTextColor={colors.muted} style={styles.input} /><Text style={localStyles.label}>Target audience</Text><TextInput value={audienceType} onChangeText={setAudienceType} placeholder="Developers" placeholderTextColor={colors.muted} style={styles.input} /><Text style={localStyles.label}>Tone</Text><TextInput value={contentTone} onChangeText={setContentTone} placeholder="Professional" placeholderTextColor={colors.muted} style={styles.input} /><Text style={localStyles.label}>Content goals</Text><View style={localStyles.wrap}>{goals.map(value => <Pressable key={value} onPress={() => toggle(contentGoals, value, setContentGoals)} style={[localStyles.chip, contentGoals.includes(value) && localStyles.chipActive]}><Text style={contentGoals.includes(value) ? styles.buttonText : styles.secondaryButtonText}>{value}</Text></Pressable>)}</View><Text style={localStyles.label}>Preferred content types</Text><View style={localStyles.wrap}>{contentTypes.map(value => <Pressable key={value} onPress={() => toggle(preferredContentTypes, value, setPreferredContentTypes)} style={[localStyles.chip, preferredContentTypes.includes(value) && localStyles.chipActive]}><Text style={preferredContentTypes.includes(value) ? styles.buttonText : styles.secondaryButtonText}>{value}</Text></Pressable>)}</View><Text style={localStyles.label}>Media preference</Text><View style={localStyles.wrap}>{mediaOptions.map(option => <Pressable key={option.value} onPress={() => setMediaPreference(option.value)} style={[localStyles.chip, mediaPreference === option.value && localStyles.chipActive]}><Text style={mediaPreference === option.value ? styles.buttonText : styles.secondaryButtonText}>{option.label}</Text></Pressable>)}</View><Text style={localStyles.label}>Topics to include</Text><TextInput value={topicPreferences} onChangeText={setTopicPreferences} placeholder="AI, React, Node.js" placeholderTextColor={colors.muted} multiline style={[styles.input, localStyles.textArea]} /><Text style={localStyles.label}>Topics to avoid</Text><TextInput value={excludedTopics} onChangeText={setExcludedTopics} placeholder="Politics, competitor brands" placeholderTextColor={colors.muted} multiline style={[styles.input, localStyles.textArea]} /></View>
        <Pressable style={styles.button} onPress={save} disabled={saving}><Text style={styles.buttonText}>{saving ? 'Saving...' : 'Save automation'}</Text></Pressable>
    </Screen>
}

const localStyles = {
    description: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 6, marginBottom: 14 },
    option: { borderWidth: 1, borderColor: colors.border, borderRadius: 9, padding: 12, marginTop: 8 },
    optionActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
    row: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, paddingVertical: 8 },
    radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: colors.border, marginRight: 9 },
    radioActive: { borderColor: colors.primary, backgroundColor: colors.primary },
    label: { color: colors.text, fontSize: 13, fontWeight: '700' as const, marginTop: 14, marginBottom: 6 },
    triggerRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 7, marginTop: 8 },
    dayInput: { flex: 1 },
    timeInput: { width: 82 },
    removeButton: { paddingHorizontal: 4, paddingVertical: 10 },
    removeText: { color: colors.danger, fontSize: 12, fontWeight: '700' as const },
    hint: { color: colors.muted, fontSize: 12, marginTop: 5 },
    wrap: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8 },
    chip: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 9 },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    account: { flexDirection: 'row' as const, alignItems: 'center' as const, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 11, marginTop: 8 },
    textArea: { minHeight: 80, textAlignVertical: 'top' as const },
    dateButton: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, backgroundColor: colors.surface, paddingHorizontal: 14, paddingVertical: 13 },
}

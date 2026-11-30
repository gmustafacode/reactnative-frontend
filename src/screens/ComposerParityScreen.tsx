import { useEffect, useState } from 'react'
import { Alert, Image, Linking, Platform, Pressable, Text, TextInput, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import * as DocumentPicker from 'expo-document-picker'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
import { Screen } from '../components/Screen'
import api from '../lib/api'
import { colors, styles } from '../theme'
import { useNavigation } from '@react-navigation/native'

type Mode = 'ai' | 'manual'
type Format = 'text' | 'image' | 'article' | 'document' | 'video'
type PublishMode = 'now' | 'schedule' | 'queue'

const steps = ['Method', 'AI Thought Studio', 'Polish & Media', 'Publish']
const formats: Format[] = ['text', 'image', 'article', 'document', 'video']
const fallbackTopics = ['The shift from manual social posting to autonomous AI agents', 'Why AI governance matters before scaling cloud infrastructure', 'Architecture patterns modern engineering teams are adopting']

export default function ComposerParityScreen() {
    const navigation = useNavigation()
    const [step, setStep] = useState(0)
    const [mode, setMode] = useState<Mode>('ai')
    const [niche, setNiche] = useState('AI & Autonomous Agents')
    const [topic, setTopic] = useState('')
    const [tone, setTone] = useState('Visionary Thought Leader')
    const [audience, setAudience] = useState('Founders, CTOs & Engineering Leaders')
    const [goal, setGoal] = useState('Provocative Insight & Framework')
    const [topics, setTopics] = useState<string[]>([])
    const [busy, setBusy] = useState(false)
    const [content, setContent] = useState('')
    const [format, setFormat] = useState<Format>('text')
    const [linkUrl, setLinkUrl] = useState('')
    const [linkTitle, setLinkTitle] = useState('')
    const [documentUrl, setDocumentUrl] = useState('')
    const [documentTitle, setDocumentTitle] = useState('')
    const [documentAsset, setDocumentAsset] = useState<DocumentPicker.DocumentPickerAsset | null>(null)
    const [mediaUrl, setMediaUrl] = useState('')
    const [mediaAsset, setMediaAsset] = useState<ImagePicker.ImagePickerAsset | null>(null)
    const [moderation, setModeration] = useState<any>(null)
    const [accounts, setAccounts] = useState<any[]>([])
    const [selected, setSelected] = useState<string[]>([])
    const [publishMode, setPublishMode] = useState<PublishMode>('now')
    const [scheduledFor, setScheduledFor] = useState('')
    const [scheduledDate, setScheduledDate] = useState(new Date())
    const [scheduledTime, setScheduledTime] = useState(new Date())
    const [pickerMode, setPickerMode] = useState<'date' | 'time' | null>(null)

    useEffect(() => {
        api.get('/social/accounts').then(({ data }) => {
            const list = Array.isArray(data) ? data : []
            setAccounts(list)
            setSelected(list.map((item: any) => item.platform))
        }).catch(() => { })
    }, [])

    async function suggestTopics() {
        setBusy(true)
        try {
            const { data } = await api.post('/ai/suggest-topics', { niche })
            setTopics(Array.isArray(data.topics) ? data.topics : fallbackTopics)
        } catch { setTopics(fallbackTopics) } finally { setBusy(false) }
    }

    async function moderateContent(value = content) {
        if (!value.trim()) return
        try { const { data } = await api.post('/ai/moderate', { content: value }); setModeration(data) } catch { setModeration(null) }
    }

    async function generate() {
        if (!topic.trim()) return Alert.alert('Choose a topic', 'Select a suggested topic or enter your own.')
        setBusy(true)
        try {
            const { data } = await api.post('/ai/generate', { topic: `${topic} (Goal: ${goal})`, tone, audience, postType: format, platform: selected[0] || 'linkedin' })
            const generated = data.content || data.text || ''
            setContent(generated)
            setStep(2)
            await moderateContent(generated)
        } catch (error: any) { Alert.alert('AI generation failed', error.response?.data?.message || 'Please try again.') } finally { setBusy(false) }
    }

    async function refine(action: string) {
        if (!content.trim()) return
        setBusy(true)
        try { const { data } = await api.post('/ai/refine', { content, action }); setContent(data.content || content) } catch { Alert.alert('Refinement failed', 'Please try again.') } finally { setBusy(false) }
    }

    function togglePlatform(platform: string) {
        setSelected(current => current.includes(platform) ? current.filter(item => item !== platform) : [...current, platform])
    }

    function formatScheduledValue(date: Date, time: Date) {
        const pad = (value: number) => String(value).padStart(2, '0')
        const offsetMinutes = -date.getTimezoneOffset()
        const offsetSign = offsetMinutes >= 0 ? '+' : '-'
        const absoluteOffset = Math.abs(offsetMinutes)
        const offset = `${offsetSign}${pad(Math.floor(absoluteOffset / 60))}:${pad(absoluteOffset % 60)}`
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(time.getHours())}:${pad(time.getMinutes())}:00${offset}`
    }

    function handleScheduleChange(event: DateTimePickerEvent, value?: Date) {
        if (event.type === 'dismissed' || !value) { setPickerMode(null); return }
        if (pickerMode === 'date') setScheduledDate(value)
        else setScheduledTime(value)
        const nextDate = pickerMode === 'date' ? value : scheduledDate
        const nextTime = pickerMode === 'time' ? value : scheduledTime
        setScheduledFor(formatScheduledValue(nextDate, nextTime))
        if (Platform.OS === 'android') setPickerMode(null)
    }

    function handleLinkedInReauthRequired() {
        Alert.alert(
            'LinkedIn Connection Expired',
            'Your LinkedIn connection has expired. Please reconnect your LinkedIn account to continue publishing.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Reconnect LinkedIn',
                    onPress: () => {
                        // Navigate to the Connect screen in MainTabs with reconnect param
                        (navigation as any).navigate('MainTabs', { screen: 'Connect', params: { reconnectLinkedIn: true } })
                    }
                }
            ]
        )
    }

    async function pickMedia() {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
        if (!permission.granted) {
            Alert.alert('Permission required', 'Allow CortexAI to access your photos and videos.')
            return
        }
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: format === 'image' ? ['images'] : ['videos'],
            allowsEditing: false,
            quality: 1,
        })
        if (!result.canceled && result.assets[0]) {
            setMediaAsset(result.assets[0])
            setMediaUrl('')
        }
    }

    function multipartFile(asset: ImagePicker.ImagePickerAsset) {
        return { uri: asset.uri, name: asset.fileName || `${format}.${format === 'image' ? 'jpg' : 'mp4'}`, type: asset.mimeType || (format === 'image' ? 'image/jpeg' : 'video/mp4') }
    }

    async function pickDocument() {
        const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true, multiple: false })
        if (!result.canceled && result.assets[0]) {
            const asset = result.assets[0]
            setDocumentAsset(asset)
            setDocumentUrl('')
            if (!documentTitle) setDocumentTitle(asset.name.replace(/\.pdf$/i, ''))
        }
    }

    function multipartDocument(asset: DocumentPicker.DocumentPickerAsset) {
        return { uri: asset.uri, name: asset.name, type: asset.mimeType || 'application/pdf' }
    }

    async function uploadMediaAsset(asset: ImagePicker.ImagePickerAsset) {
        const body = new FormData()
        const file = multipartFile(asset)
        body.append('file', file as any)
        body.append(format, file as any)
        const { data } = await api.post('/media/upload', body, { headers: { 'Content-Type': 'multipart/form-data' } })
        return data?.url as string | undefined
    }

    async function uploadDocumentAsset(asset: DocumentPicker.DocumentPickerAsset) {
        const body = new FormData()
        body.append('file', multipartDocument(asset) as any)
        body.append('document', multipartDocument(asset) as any)
        const { data } = await api.post('/media/upload', body, { headers: { 'Content-Type': 'multipart/form-data' } })
        return data?.url as string | undefined
    }

    async function publish() {
        if (!content.trim()) return Alert.alert('Empty content', 'Write or generate content first.')
        if (!selected.length) return Alert.alert('Select a platform', 'Connect and select at least one platform.')
        if (format === 'image' && !mediaAsset && !mediaUrl.trim()) return Alert.alert('Image required', 'Choose an image from your gallery or provide an image URL.')
        if (format === 'video' && !mediaAsset && !mediaUrl.trim()) return Alert.alert('Video required', 'Choose a video from your gallery or provide a video URL.')
        if (publishMode === 'schedule' && !scheduledFor) return Alert.alert('Schedule time required', 'Enter a date and time.')
        setBusy(true)
        try {
            let publishedDirectly = false
            let uploadedMediaUrl = mediaUrl
            if (mediaAsset && publishMode !== 'now') uploadedMediaUrl = await uploadMediaAsset(mediaAsset) || ''
            let uploadedDocumentUrl = documentUrl
            if (documentAsset && publishMode !== 'now') uploadedDocumentUrl = await uploadDocumentAsset(documentAsset) || ''
            if (publishMode === 'now') {
                if (selected.includes('linkedin')) {
                    if (format === 'text') await api.post('/social/linkedin/post/text', { text: content })
                    if (format === 'article') await api.post('/social/linkedin/post/article', { text: content, url: linkUrl, title: linkTitle || linkUrl, description: content })
                    if (format === 'image' && mediaAsset) { const body = new FormData(); body.append('text', content); body.append('image', multipartFile(mediaAsset) as any); await api.post('/social/linkedin/post/image', body, { headers: { 'Content-Type': 'multipart/form-data' } }) }
                    else if (format === 'image' && mediaUrl) await api.post('/social/linkedin/post/image', { text: content, imageUrl: mediaUrl })
                    if (format === 'video' && mediaAsset) { const body = new FormData(); body.append('text', content); body.append('video', multipartFile(mediaAsset) as any); body.append('file', multipartFile(mediaAsset) as any); await api.post('/social/linkedin/post/video', body, { headers: { 'Content-Type': 'multipart/form-data' } }) }
                    else if (format === 'video' && mediaUrl) await api.post('/social/linkedin/post/video', { text: content, videoUrl: mediaUrl })
                    if (format === 'document' && documentAsset) { const body = new FormData(); body.append('text', content); body.append('title', documentTitle || 'Document'); body.append('document', multipartDocument(documentAsset) as any); await api.post('/social/linkedin/post/document', body, { headers: { 'Content-Type': 'multipart/form-data' } }) }
                    else if (format === 'document' && documentUrl) await api.post('/social/linkedin/post/document', { text: content, title: documentTitle || 'Document', documentUrl })
                    publishedDirectly = format === 'text' || format === 'article' || (format === 'image' && Boolean(mediaAsset || mediaUrl)) || (format === 'video' && Boolean(mediaAsset || mediaUrl)) || (format === 'document' && Boolean(documentAsset || documentUrl))
                }
                if (selected.includes('facebook')) {
                    if (format === 'text') await api.post('/social/facebook/post/text', { message: content })
                    if (format === 'article') await api.post('/social/facebook/post/text', { message: content, link: linkUrl })
                    if (format === 'image' && mediaAsset) { const body = new FormData(); body.append('caption', content); body.append('image', multipartFile(mediaAsset) as any); await api.post('/social/facebook/post/image', body, { headers: { 'Content-Type': 'multipart/form-data' } }) }
                    else if (format === 'image' && mediaUrl) await api.post('/social/facebook/post/image', { caption: content, imageUrl: mediaUrl })
                    if (format === 'video' && mediaAsset) { const body = new FormData(); body.append('text', content); body.append('description', content); body.append('video', multipartFile(mediaAsset) as any); body.append('file', multipartFile(mediaAsset) as any); await api.post('/social/facebook/post/video', body, { headers: { 'Content-Type': 'multipart/form-data' } }) }
                    else if (format === 'video' && mediaUrl) await api.post('/social/facebook/post/video', { text: content, description: content, videoUrl: mediaUrl })
                    if (format === 'document') await api.post('/social/facebook/post/text', { message: `${documentTitle ? `${documentTitle}\n\n` : ''}${content}` })
                    publishedDirectly = publishedDirectly || format === 'text' || format === 'article' || format === 'document' || (format === 'image' && Boolean(mediaUrl)) || (format === 'video' && Boolean(mediaUrl))
                }
            }
            if (!publishedDirectly) {
                await api.post('/posts', { content, contentText: content, postType: format.toUpperCase(), platforms: selected, status: publishMode === 'schedule' ? 'scheduled' : 'queued', scheduledFor: publishMode === 'schedule' ? scheduledFor : undefined, linkUrl: format === 'article' ? linkUrl : undefined, title: format === 'article' ? linkTitle : format === 'document' ? documentTitle : undefined, mediaUrl: format === 'image' || format === 'video' ? uploadedMediaUrl : format === 'document' ? uploadedDocumentUrl : undefined })
            }
            Alert.alert('Success', publishMode === 'now' ? 'Post published.' : publishMode === 'schedule' ? 'Post scheduled.' : 'Post added to queue.')
            reset()
        } catch (error: any) {
            const backendMsg = error.response?.data?.message || 'Publishing failed.';
            const backendErr = error.response?.data?.error;
            const errorCode = error.response?.data?.code;

            // Handle LinkedIn reauth required error
            if (errorCode === 'LINKEDIN_REAUTH_REQUIRED') {
                handleLinkedInReauthRequired()
                setBusy(false)
                return
            }

            let detail = '';
            if (backendErr) {
                detail = typeof backendErr === 'string'
                    ? backendErr
                    : (backendErr.message || backendErr.code || JSON.stringify(backendErr));
            }
            Alert.alert('Publishing failed', detail ? `${backendMsg}\n\n${detail}` : backendMsg);
        } finally { setBusy(false) }
    }

    function reset() {
        setStep(0); setTopic(''); setContent(''); setModeration(null); setLinkUrl(''); setLinkTitle(''); setDocumentUrl(''); setDocumentTitle(''); setDocumentAsset(null); setMediaUrl(''); setMediaAsset(null); setPublishMode('now'); setScheduledFor('')
    }

    function goBack() {
        if (step === 2 && mode === 'manual') setStep(0)
        else setStep(current => Math.max(0, current - 1))
    }

    function goNext() {
        if (step === 0) {
            setStep(mode === 'ai' ? 1 : 2)
            if (mode === 'ai' && !topics.length) suggestTopics()
        } else if (step === 1) {
            generate()
        } else if (step === 2) {
            if (!content.trim()) return Alert.alert('Empty content', 'Write or generate content first.')
            setStep(3)
        }
    }

    const canNext = step !== 2 || Boolean(content.trim())

    return <Screen title="Content Composer" subtitle="Craft high-impact content using the same AI workflow as the web composer.">
        <View style={localStyles.steps}>{steps.map((label, index) => <View key={label} style={localStyles.step}><View style={[localStyles.stepCircle, { backgroundColor: index <= step ? colors.primary : colors.border }]}><Text style={{ color: index <= step ? '#fff' : colors.muted, fontWeight: '700' }}>{index + 1}</Text></View><Text style={[styles.muted, { fontSize: 11, marginTop: 5 }]}>{label}</Text></View>)}</View>

        {step === 0 ? <View style={styles.card}>
            <Text style={styles.heading}>How would you like to create content?</Text>
            <Text style={localStyles.help}>Choose AI thought leadership or manual writing.</Text>
            {([['ai', 'AI Thought Studio', 'Generate strategic content with AI.'], ['manual', 'Manual writing', 'Write and polish your own content.']] as const).map(([value, label, description]) => <Pressable key={value} onPress={() => setMode(value)} style={[localStyles.option, { borderColor: mode === value ? colors.primary : colors.border, backgroundColor: mode === value ? colors.primarySoft : colors.surface }]}><Text style={styles.heading}>{label}</Text><Text style={localStyles.help}>{description}</Text></Pressable>)}
        </View> : null}

        {step === 1 ? <View style={styles.card}>
            <Text style={styles.heading}>AI Thought Studio</Text>
            <TextInput value={niche} onChangeText={setNiche} placeholder="Industry or niche" placeholderTextColor={colors.muted} style={[styles.input, localStyles.field]} />
            <Pressable style={[styles.secondaryButton, { marginTop: 10 }]} onPress={suggestTopics} disabled={busy}><Text style={styles.secondaryButtonText}>{busy ? 'Loading...' : 'Suggest topics'}</Text></Pressable>
            {topics.map(value => <Pressable key={value} onPress={() => setTopic(value)} style={[localStyles.topic, topic === value && { borderColor: colors.primary, backgroundColor: colors.primarySoft }]}><Text style={styles.body}>{value}</Text></Pressable>)}
            <TextInput value={topic} onChangeText={setTopic} placeholder="Or enter your own topic" placeholderTextColor={colors.muted} style={[styles.input, localStyles.field]} />
            <TextInput value={tone} onChangeText={setTone} placeholder="Tone" placeholderTextColor={colors.muted} style={[styles.input, localStyles.field]} />
            <TextInput value={audience} onChangeText={setAudience} placeholder="Target audience" placeholderTextColor={colors.muted} style={[styles.input, localStyles.field]} />
            <TextInput value={goal} onChangeText={setGoal} placeholder="Post goal" placeholderTextColor={colors.muted} style={[styles.input, localStyles.field]} />
        </View> : null}

        {step === 2 ? <View style={styles.card}>
            <Text style={styles.heading}>Polish & Media</Text>
            <TextInput value={content} onChangeText={setContent} multiline placeholder="Write or generate your post content" placeholderTextColor={colors.muted} style={[styles.input, localStyles.contentInput]} />
            <View style={localStyles.wrap}>{formats.map(value => <Pressable key={value} onPress={() => setFormat(value)} style={[localStyles.chip, format === value && localStyles.chipActive]}><Text style={format === value ? styles.buttonText : styles.secondaryButtonText}>{value}</Text></Pressable>)}</View>
            {format === 'article' ? <><TextInput value={linkTitle} onChangeText={setLinkTitle} placeholder="Article title" placeholderTextColor={colors.muted} style={[styles.input, localStyles.field]} /><TextInput value={linkUrl} onChangeText={setLinkUrl} placeholder="Article URL" placeholderTextColor={colors.muted} style={[styles.input, localStyles.field]} /></> : null}
            {format === 'image' ? <><Pressable style={[styles.secondaryButton, localStyles.mediaButton]} onPress={pickMedia}><Text style={styles.secondaryButtonText}>{mediaAsset ? 'Change image' : 'Choose image from gallery'}</Text></Pressable>{mediaAsset ? <View style={localStyles.selectedMedia}><Image source={{ uri: mediaAsset.uri }} style={localStyles.imagePreview} /><Text style={styles.muted} numberOfLines={1}>{mediaAsset.fileName || 'Gallery image selected'}</Text><Pressable onPress={() => setMediaAsset(null)}><Text style={localStyles.removeMedia}>Remove</Text></Pressable></View> : null}<TextInput value={mediaUrl} onChangeText={value => { setMediaUrl(value); setMediaAsset(null) }} placeholder="Image URL" placeholderTextColor={colors.muted} style={[styles.input, localStyles.field]} /></> : null}
            {format === 'video' ? <><Pressable style={[styles.secondaryButton, localStyles.mediaButton]} onPress={pickMedia}><Text style={styles.secondaryButtonText}>{mediaAsset ? 'Change video' : 'Choose video from gallery'}</Text></Pressable>{mediaAsset ? <View style={localStyles.selectedMedia}><Text style={styles.body} numberOfLines={1}>{mediaAsset.fileName || 'Gallery video selected'}</Text><Pressable onPress={() => setMediaAsset(null)}><Text style={localStyles.removeMedia}>Remove</Text></Pressable></View> : null}<TextInput value={mediaUrl} onChangeText={value => { setMediaUrl(value); setMediaAsset(null) }} placeholder="Video URL" placeholderTextColor={colors.muted} style={[styles.input, localStyles.field]} /></> : null}
            {format === 'document' ? <><Pressable style={[styles.secondaryButton, localStyles.mediaButton]} onPress={pickDocument}><Text style={styles.secondaryButtonText}>{documentAsset ? 'Change PDF document' : 'Choose PDF from device'}</Text></Pressable>{documentAsset ? <View style={localStyles.selectedMedia}><Text style={styles.body} numberOfLines={1}>{documentAsset.name}</Text><Pressable onPress={() => setDocumentAsset(null)}><Text style={localStyles.removeMedia}>Remove</Text></Pressable></View> : null}<TextInput value={documentTitle} onChangeText={setDocumentTitle} placeholder="Document title" placeholderTextColor={colors.muted} style={[styles.input, localStyles.field]} /><TextInput value={documentUrl} onChangeText={value => { setDocumentUrl(value); setDocumentAsset(null) }} placeholder="Document URL" placeholderTextColor={colors.muted} style={[styles.input, localStyles.field]} /></> : null}
            <View style={localStyles.wrap}>{['hook', 'shorten', 'expand', 'hashtags'].map(action => <Pressable key={action} onPress={() => refine(action)} disabled={busy} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>{action}</Text></Pressable>)}</View>
            {moderation ? <Text style={[styles.muted, { marginTop: 12 }]}>Moderation: {moderation.safe ? 'Safe' : 'Needs review'}</Text> : null}
        </View> : null}

        {step === 3 ? <View style={styles.card}>
            <Text style={styles.heading}>Publish</Text>
            <Text style={localStyles.help}>Choose where and when to publish your content.</Text>
            <View style={localStyles.wrap}>{accounts.map(account => <Pressable key={account._id} onPress={() => togglePlatform(account.platform)} style={[localStyles.chip, selected.includes(account.platform) && localStyles.chipActive]}><Text style={selected.includes(account.platform) ? styles.buttonText : styles.secondaryButtonText}>{account.platform}</Text></Pressable>)}</View>
            {!accounts.length ? <Text style={[styles.muted, { marginTop: 12 }]}>No connected platforms yet.</Text> : null}
            <View style={localStyles.wrap}>{(['now', 'schedule', 'queue'] as PublishMode[]).map(value => <Pressable key={value} onPress={() => setPublishMode(value)} style={[localStyles.chip, publishMode === value && localStyles.chipActive]}><Text style={publishMode === value ? styles.buttonText : styles.secondaryButtonText}>{value === 'now' ? 'Publish now' : value === 'schedule' ? 'Schedule' : 'Add to queue'}</Text></Pressable>)}</View>
            {publishMode === 'schedule' ? <><Text style={localStyles.scheduleValue}>{scheduledFor || 'Choose a date and time'}</Text><View style={localStyles.wrap}><Pressable style={styles.secondaryButton} onPress={() => setPickerMode('date')}><Text style={styles.secondaryButtonText}>Choose date</Text></Pressable><Pressable style={styles.secondaryButton} onPress={() => setPickerMode('time')}><Text style={styles.secondaryButtonText}>Choose time</Text></Pressable></View>{pickerMode ? <DateTimePicker value={pickerMode === 'date' ? scheduledDate : scheduledTime} mode={pickerMode} onChange={handleScheduleChange} minimumDate={pickerMode === 'date' ? new Date() : undefined} /> : null}</> : null}
            <Pressable style={[styles.button, { marginTop: 12 }]} onPress={publish} disabled={busy}><Text style={styles.buttonText}>{busy ? 'Publishing...' : publishMode === 'now' ? 'Publish now' : publishMode === 'schedule' ? 'Schedule post' : 'Add to queue'}</Text></Pressable>
        </View> : null}

        <View style={localStyles.navigation}><Pressable onPress={goBack} disabled={step === 0 || busy} style={[styles.secondaryButton, localStyles.navButton, { opacity: step === 0 || busy ? 0.45 : 1 }]}><Text style={styles.secondaryButtonText}>Back</Text></Pressable>{step < 3 ? <Pressable onPress={goNext} disabled={busy || !canNext} style={[styles.button, localStyles.navButton, { opacity: busy || !canNext ? 0.45 : 1 }]}><Text style={styles.buttonText}>{step === 1 && busy ? 'Generating...' : 'Next'}</Text></Pressable> : null}</View>
    </Screen>
}

const localStyles = {
    steps: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, marginBottom: 16 },
    step: { alignItems: 'center' as const, flex: 1 },
    stepCircle: { width: 30, height: 30, borderRadius: 15, alignItems: 'center' as const, justifyContent: 'center' as const },
    help: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 6, marginBottom: 16 },
    option: { borderWidth: 1, borderRadius: 10, padding: 15, marginBottom: 10 },
    field: { marginTop: 10 },
    topic: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 11, marginTop: 8 },
    contentInput: { minHeight: 180, textAlignVertical: 'top' as const, marginTop: 14 },
    wrap: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8, marginTop: 12 },
    chip: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    mediaButton: { marginTop: 12 },
    selectedMedia: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8, marginTop: 10, padding: 8, borderWidth: 1, borderColor: colors.border, borderRadius: 8 },
    imagePreview: { width: 48, height: 48, borderRadius: 6 },
    removeMedia: { color: colors.danger, fontSize: 12, fontWeight: '700' as const },
    navigation: { flexDirection: 'row' as const, gap: 10, marginTop: 4, marginBottom: 18 },
    navButton: { flex: 1 },
    scheduleValue: { color: colors.text, fontSize: 14, fontWeight: '600' as const, marginTop: 12 },
}

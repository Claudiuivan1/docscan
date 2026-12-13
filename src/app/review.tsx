import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  Text,
  useWindowDimensions,
  View,
  type ImageStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RenameModal } from '../components/RenameModal';
import { createPdf, defaultDocName, openDoc } from '../lib/documents';
import { processImage } from '../lib/images';
import { useScan, type Page, type ScanFilter } from '../lib/scan-context';
import { colors } from '../lib/theme';

const FILTERS: { key: ScanFilter; label: string }[] = [
  { key: 'color', label: 'Originale' },
  { key: 'gray', label: 'Grigi' },
  { key: 'bw', label: 'B/N documento' },
];

/** Anteprima del filtro (Android supporta la prop `filter` sulle Image). */
const PREVIEW_FILTER: Record<ScanFilter, ImageStyle['filter']> = {
  color: undefined,
  gray: 'grayscale(1) contrast(1.15)',
  bw: 'grayscale(1) contrast(1.9) brightness(1.12)',
};

const PADDING = 16;
const GAP = 12;

export default function Review() {
  const { pages, filter, setFilter, replacePage, removePage, movePage, reset } = useScan();
  const { width } = useWindowDimensions();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [naming, setNaming] = useState(false);
  const [saving, setSaving] = useState(false);

  const cardW = (width - PADDING * 2 - GAP) / 2;

  const rotate = async (page: Page) => {
    setBusyId(page.id);
    try {
      replacePage(page.id, await processImage(page.uri, { rotate: 90, id: page.id }));
    } catch (e) {
      Alert.alert('Rotazione non riuscita', String(e));
    } finally {
      setBusyId(null);
    }
  };

  const remove = (page: Page, index: number) =>
    Alert.alert(`Eliminare la pagina ${index + 1}?`, undefined, [
      { text: 'Annulla', style: 'cancel' },
      { text: 'Elimina', style: 'destructive', onPress: () => removePage(page.id) },
    ]);

  const save = async (name: string) => {
    setNaming(false);
    setSaving(true);
    try {
      const doc = await createPdf(pages, filter, name);
      reset();
      router.back();
      Alert.alert('PDF salvato', `"${doc.name}" è stato salvato.`, [
        { text: 'OK', style: 'cancel' },
        { text: 'Apri', onPress: () => openDoc(doc).catch(() => {}) },
      ]);
    } catch (e) {
      Alert.alert('Creazione PDF non riuscita', String(e));
    } finally {
      setSaving(false);
    }
  };

  const openCrop = (id: string) => router.push({ pathname: '/crop', params: { id } });

  if (pages.length === 0) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-paper p-6">
        <Text className="text-base text-ink-soft">Nessuna pagina acquisita.</Text>
        <Pressable
          onPress={() => router.replace('/scan')}
          className="h-14 flex-row items-center justify-center gap-2 self-stretch rounded-lg bg-accent"
        >
          <Ionicons name="camera-outline" size={20} color="#fff" />
          <Text className="text-[17px] font-bold text-white">Apri fotocamera</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-paper" edges={['bottom']}>
      <View className="mx-4 mt-1 flex-row rounded-md bg-line p-1">
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              className={`flex-1 items-center rounded-[10px] py-2.5 ${active ? 'bg-surface' : ''}`}
            >
              <Text className={`text-sm font-semibold ${active ? 'text-ink' : 'text-ink-soft'}`}>{f.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={pages}
        keyExtractor={(p) => p.id}
        numColumns={2}
        columnWrapperClassName="gap-3"
        contentContainerClassName="p-4 gap-3"
        renderItem={({ item, index }) => (
          <View className="rounded-md border border-line bg-surface p-2" style={{ width: cardW }}>
            <Pressable onPress={() => openCrop(item.id)}>
              <View className="overflow-hidden rounded-sm bg-white" style={{ height: cardW * 1.414 }}>
                <Image
                  source={{ uri: item.uri }}
                  resizeMode="contain"
                  className="absolute inset-0"
                  style={{ filter: PREVIEW_FILTER[filter] }}
                />
                {busyId === item.id && (
                  <View className="absolute inset-0 items-center justify-center bg-white/70">
                    <ActivityIndicator color={colors.accent} />
                  </View>
                )}
              </View>
            </Pressable>
            <View className="absolute left-3.5 top-3.5 h-[26px] min-w-[26px] items-center justify-center rounded-full bg-night/75 px-[7px]">
              <Text className="text-xs font-extrabold text-white">{index + 1}</Text>
            </View>
            <View className="mt-2 flex-row justify-between">
              <Tool icon="chevron-back" disabled={index === 0} onPress={() => movePage(item.id, -1)} />
              <Tool icon="crop" onPress={() => openCrop(item.id)} />
              <Tool icon="refresh" disabled={!!busyId} onPress={() => rotate(item)} />
              <Tool icon="trash-outline" color={colors.danger} onPress={() => remove(item, index)} />
              <Tool
                icon="chevron-forward"
                disabled={index === pages.length - 1}
                onPress={() => movePage(item.id, 1)}
              />
            </View>
          </View>
        )}
      />

      <View className="flex-row gap-2.5 px-4 pb-3 pt-2">
        <Pressable
          onPress={() => router.replace('/scan')}
          className="h-14 flex-row items-center gap-1.5 rounded-lg border border-line bg-surface px-[18px]"
        >
          <Ionicons name="add" size={22} color={colors.ink} />
          <Text className="text-base font-semibold text-ink">Pagina</Text>
        </Pressable>
        <Pressable
          onPress={() => setNaming(true)}
          disabled={saving}
          className="h-14 flex-1 flex-row items-center justify-center gap-2 rounded-lg bg-accent active:scale-[0.98]"
        >
          <Ionicons name="document-outline" size={20} color="#fff" />
          <Text className="text-[17px] font-bold text-white">Salva PDF</Text>
        </Pressable>
      </View>

      <RenameModal
        visible={naming}
        title="Nome del PDF"
        confirmLabel="Crea PDF"
        initial={defaultDocName()}
        onCancel={() => setNaming(false)}
        onConfirm={save}
      />

      <Modal visible={saving} transparent animationType="fade">
        <View className="flex-1 items-center justify-center bg-black/50">
          <View className="items-center gap-3.5 rounded-lg bg-surface p-7">
            <ActivityIndicator size="large" color={colors.accent} />
            <Text className="text-base font-semibold text-ink">Creazione del PDF…</Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Tool({
  icon,
  onPress,
  disabled,
  color = colors.ink,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  disabled?: boolean;
  color?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      className={`rounded-sm p-1.5 active:bg-paper ${disabled ? 'opacity-25' : ''}`}
    >
      <Ionicons name={icon} size={18} color={color} />
    </Pressable>
  );
}

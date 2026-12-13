import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RenameModal } from '../components/RenameModal';
import {
  deleteDoc,
  formatDate,
  formatSize,
  listDocs,
  openDoc,
  renameDoc,
  shareDoc,
  type SavedDoc,
} from '../lib/documents';
import { importFromGallery } from '../lib/import';
import { useScan } from '../lib/scan-context';
import { colors } from '../lib/theme';

export default function Home() {
  const { reset, addPages } = useScan();
  const [docs, setDocs] = useState<SavedDoc[]>([]);
  const [renaming, setRenaming] = useState<SavedDoc | null>(null);
  const [importing, setImporting] = useState(false);

  const reload = useCallback(() => {
    try {
      setDocs(listDocs());
    } catch (e) {
      console.warn(e);
    }
  }, []);
  useFocusEffect(reload);

  const startScan = () => {
    reset();
    router.push('/scan');
  };

  const startImport = async () => {
    try {
      setImporting(true);
      const pages = await importFromGallery();
      if (pages.length) {
        reset();
        addPages(pages);
        router.push('/review');
      }
    } catch (e) {
      Alert.alert('Importazione non riuscita', String(e));
    } finally {
      setImporting(false);
    }
  };

  const showActions = (doc: SavedDoc) => {
    Alert.alert(doc.name, undefined, [
      { text: 'Rinomina', onPress: () => setRenaming(doc) },
      {
        text: 'Elimina',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Eliminare il documento?', `"${doc.name}" verrà eliminato definitivamente.`, [
            { text: 'Annulla', style: 'cancel' },
            {
              text: 'Elimina',
              style: 'destructive',
              onPress: () => {
                deleteDoc(doc);
                reload();
              },
            },
          ]),
      },
      { text: 'Chiudi', style: 'cancel' },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-paper" edges={['top', 'bottom']}>
      <View className="px-5 pb-3 pt-4">
        <Text className="text-[32px] font-extrabold tracking-tight text-ink">DocScan</Text>
        <Text className="mt-0.5 text-[15px] text-ink-soft">
          {docs.length === 0
            ? 'Nessun documento salvato'
            : `${docs.length} ${docs.length === 1 ? 'documento' : 'documenti'}`}
        </Text>
      </View>

      <FlatList
        data={docs}
        keyExtractor={(d) => d.uri}
        contentContainerClassName={docs.length === 0 ? 'grow justify-center px-8' : 'px-4 pb-6 gap-2.5'}
        ListEmptyComponent={
          <View className="-mt-16 items-center gap-2.5">
            <View className="mb-1.5 h-[84px] w-[84px] items-center justify-center rounded-full bg-accent-soft">
              <Ionicons name="document-text-outline" size={40} color={colors.accent} />
            </View>
            <Text className="text-center text-[19px] font-bold text-ink">Scansiona il tuo primo documento</Text>
            <Text className="text-center text-[15px] leading-[21px] text-ink-soft">
              Inquadra il foglio con la fotocamera, aggiungi tutte le pagine che vuoi e salvale in un unico PDF.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => openDoc(item).catch((e) => Alert.alert('Impossibile aprire il PDF', String(e)))}
            onLongPress={() => showActions(item)}
            className="flex-row items-center gap-3 rounded-md border border-line bg-surface p-3 active:opacity-70"
          >
            <View className="h-[54px] w-11 items-center justify-end rounded-md bg-danger-soft pb-2">
              <Text className="text-[11px] font-extrabold tracking-wide text-danger">PDF</Text>
            </View>
            <View className="flex-1">
              <Text className="text-base font-semibold text-ink" numberOfLines={1}>
                {item.name}
              </Text>
              <Text className="mt-0.5 text-[13px] text-ink-soft">
                {formatDate(item.modified)} · {formatSize(item.size)}
              </Text>
            </View>
            <Pressable hitSlop={8} onPress={() => shareDoc(item)} className="p-1.5">
              <Ionicons name="share-outline" size={22} color={colors.ink} />
            </Pressable>
            <Pressable hitSlop={8} onPress={() => showActions(item)} className="p-1.5">
              <Ionicons name="ellipsis-vertical" size={20} color={colors.inkSoft} />
            </Pressable>
          </Pressable>
        )}
      />

      <View className="flex-row gap-2.5 px-4 pb-3 pt-2">
        <Pressable
          onPress={startImport}
          disabled={importing}
          className="h-[58px] w-[58px] items-center justify-center rounded-lg border border-line bg-surface"
        >
          {importing ? (
            <ActivityIndicator color={colors.ink} />
          ) : (
            <Ionicons name="images-outline" size={22} color={colors.ink} />
          )}
        </Pressable>
        <Pressable
          onPress={startScan}
          className="h-[58px] flex-1 flex-row items-center justify-center gap-2.5 rounded-lg bg-accent active:scale-[0.98]"
        >
          <Ionicons name="scan-outline" size={22} color="#fff" />
          <Text className="text-[17px] font-bold text-white">Nuova scansione</Text>
        </Pressable>
      </View>

      <RenameModal
        visible={!!renaming}
        title="Rinomina documento"
        initial={renaming?.name ?? ''}
        onCancel={() => setRenaming(null)}
        onConfirm={(name) => {
          if (renaming) {
            try {
              renameDoc(renaming, name);
            } catch (e) {
              Alert.alert('Impossibile rinominare', String(e));
            }
          }
          setRenaming(null);
          reload();
        }}
      />
    </SafeAreaView>
  );
}

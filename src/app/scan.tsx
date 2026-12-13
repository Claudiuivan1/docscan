import Ionicons from '@expo/vector-icons/Ionicons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { processImage } from '../lib/images';
import { importFromGallery } from '../lib/import';
import { useScan } from '../lib/scan-context';
import { colors } from '../lib/theme';

const CORNER = 'absolute h-7 w-7 border-white';

export default function Scan() {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const { pages, addPages, reset } = useScan();
  const [ready, setReady] = useState(false);
  const [torch, setTorch] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flash] = useState(() => new Animated.Value(0));

  if (!permission) return <View className="flex-1 bg-night" />;

  if (!permission.granted) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center gap-3 bg-night p-6">
        <Ionicons name="camera-outline" size={48} color={colors.onDark} />
        <Text className="text-center text-xl font-bold text-white">{"Serve l'accesso alla fotocamera"}</Text>
        <Text className="text-center text-[15px] leading-[21px] text-white/75">
          Per scansionare i documenti DocScan deve poter usare la fotocamera.
        </Text>
        <Pressable className="mt-2 rounded-md bg-accent px-5 py-3.5" onPress={requestPermission}>
          <Text className="text-base font-bold text-white">Consenti accesso</Text>
        </Pressable>
        <Pressable onPress={() => router.back()} className="p-3">
          <Text className="text-white/70">Indietro</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const capture = async () => {
    if (!cameraRef.current || !ready || busy) return;
    setBusy(true);
    flash.setValue(1);
    Animated.timing(flash, { toValue: 0, duration: 250, useNativeDriver: true }).start();
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.9 });
      addPages([await processImage(photo.uri)]);
    } catch (e) {
      Alert.alert('Scatto non riuscito', String(e));
    } finally {
      setBusy(false);
    }
  };

  const fromGallery = async () => {
    try {
      setBusy(true);
      const imported = await importFromGallery();
      if (imported.length) addPages(imported);
    } catch (e) {
      Alert.alert('Importazione non riuscita', String(e));
    } finally {
      setBusy(false);
    }
  };

  const close = () => {
    if (pages.length === 0) return router.back();
    Alert.alert('Scartare la scansione?', `Hai acquisito ${pages.length} pagine non ancora salvate.`, [
      { text: 'Continua', style: 'cancel' },
      {
        text: 'Scarta',
        style: 'destructive',
        onPress: () => {
          reset();
          router.back();
        },
      },
    ]);
  };

  const last = pages[pages.length - 1];

  return (
    <View className="flex-1 bg-night">
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torch}
        onCameraReady={() => setReady(true)}
      />

      {/* Guida A4 */}
      <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
        <View className="w-[82%]" style={{ aspectRatio: 1 / 1.414 }}>
          <View className={`${CORNER} left-0 top-0 rounded-tl-[10px] border-l-[3px] border-t-[3px]`} />
          <View className={`${CORNER} right-0 top-0 rounded-tr-[10px] border-r-[3px] border-t-[3px]`} />
          <View className={`${CORNER} bottom-0 left-0 rounded-bl-[10px] border-b-[3px] border-l-[3px]`} />
          <View className={`${CORNER} bottom-0 right-0 rounded-br-[10px] border-b-[3px] border-r-[3px]`} />
        </View>
      </View>

      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: '#fff', opacity: flash }]}
      />

      <SafeAreaView className="absolute inset-0 justify-between" edges={['top', 'bottom']}>
        <View className="flex-row items-center justify-between p-3">
          <Pressable
            onPress={close}
            hitSlop={8}
            className="h-11 w-11 items-center justify-center rounded-full bg-black/50"
          >
            <Ionicons name="close" size={24} color="#fff" />
          </Pressable>
          <Text className="overflow-hidden rounded-full bg-black/50 px-3 py-1.5 text-[13px] font-semibold text-white">
            Inquadra il documento nella cornice
          </Text>
          <Pressable
            onPress={() => setTorch((t) => !t)}
            hitSlop={8}
            className="h-11 w-11 items-center justify-center rounded-full bg-black/50"
          >
            <Ionicons name={torch ? 'flash' : 'flash-off'} size={22} color={torch ? '#FFD84D' : '#fff'} />
          </Pressable>
        </View>

        <View>
          {pages.length > 0 && (
            <Pressable
              onPress={() => router.replace('/review')}
              className="mb-4 flex-row items-center gap-1.5 self-center rounded-full bg-white px-[18px] py-2.5"
            >
              <Text className="text-[15px] font-bold text-ink">
                Fine · {pages.length} {pages.length === 1 ? 'pagina' : 'pagine'}
              </Text>
              <Ionicons name="arrow-forward" size={18} color={colors.ink} />
            </Pressable>
          )}

          <View className="flex-row items-center justify-between bg-black/30 px-8 pb-6 pt-4">
            <Pressable onPress={fromGallery} disabled={busy} className="h-14 w-14 items-center justify-center">
              <Ionicons name="images-outline" size={26} color="#fff" />
            </Pressable>

            <Pressable
              onPress={capture}
              disabled={!ready || busy}
              className="h-[78px] w-[78px] items-center justify-center rounded-full border-4 border-white active:scale-95"
            >
              <View className="h-[62px] w-[62px] items-center justify-center rounded-full bg-white">
                {busy && <ActivityIndicator color={colors.ink} />}
              </View>
            </Pressable>

            {last ? (
              <Pressable onPress={() => router.replace('/review')} className="h-14 w-14">
                <Image source={{ uri: last.uri }} className="h-14 w-14 rounded-sm border-2 border-white" />
                <View className="absolute -right-2 -top-2 h-6 min-w-[24px] items-center justify-center rounded-full bg-accent px-1.5">
                  <Text className="text-xs font-extrabold text-white">{pages.length}</Text>
                </View>
              </Pressable>
            ) : (
              <View className="h-14 w-14" />
            )}
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

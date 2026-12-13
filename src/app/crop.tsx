import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  PanResponder,
  Pressable,
  Text,
  View,
  type LayoutChangeEvent,
  type PanResponderInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { processImage } from '../lib/images';
import { useScan } from '../lib/scan-context';

type Rect = { x: number; y: number; w: number; h: number };
type Corner = 'tl' | 'tr' | 'bl' | 'br';
const CORNERS: Corner[] = ['tl', 'tr', 'bl', 'br'];
const MIN = 48;
const HANDLE = 36; // = h-9 / w-9
const SHADE = 'absolute bg-black/60';

export default function Crop() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pages, replacePage } = useScan();
  const page = pages.find((p) => p.id === id);

  // Area in cui l'immagine viene mostrata (contain), in coordinate del contenitore
  const [box, setBox] = useState<{ ox: number; oy: number; w: number; h: number; scale: number } | null>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [saving, setSaving] = useState(false);
  const rectRef = useRef<Rect | null>(null);
  const boxRef = useRef(box);

  const updateRect = (r: Rect) => {
    rectRef.current = r;
    setRect(r);
  };

  const onLayout = (e: LayoutChangeEvent) => {
    if (!page) return;
    const { width: cw, height: ch } = e.nativeEvent.layout;
    const scale = Math.min(cw / page.width, ch / page.height);
    const w = page.width * scale;
    const h = page.height * scale;
    const b = { ox: (cw - w) / 2, oy: (ch - h) / 2, w, h, scale };
    boxRef.current = b;
    setBox(b);
    if (!rectRef.current) updateRect({ x: 0, y: 0, w, h });
  };

  // Gli handler leggono i ref solo durante i gesti, mai durante il render.
  // eslint-disable-next-line react-hooks/refs
  const [responders] = useState(() => {
    const make = (corner: Corner | 'move'): PanResponderInstance => {
      let start: Rect = { x: 0, y: 0, w: 0, h: 0 };
      return PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          if (rectRef.current) start = { ...rectRef.current };
        },
        onPanResponderMove: (_, g) => {
          const b = boxRef.current;
          if (!b) return;
          let { x, y, w, h } = start;
          const right = start.x + start.w;
          const bottom = start.y + start.h;

          if (corner === 'move') {
            x = clamp(start.x + g.dx, 0, b.w - start.w);
            y = clamp(start.y + g.dy, 0, b.h - start.h);
            return updateRect({ x, y, w, h });
          }
          if (corner === 'tl' || corner === 'bl') {
            x = clamp(start.x + g.dx, 0, right - MIN);
            w = right - x;
          } else {
            w = clamp(start.w + g.dx, MIN, b.w - start.x);
          }
          if (corner === 'tl' || corner === 'tr') {
            y = clamp(start.y + g.dy, 0, bottom - MIN);
            h = bottom - y;
          } else {
            h = clamp(start.h + g.dy, MIN, b.h - start.y);
          }
          updateRect({ x, y, w, h });
        },
      });
    };
    return {
      move: make('move'),
      tl: make('tl'),
      tr: make('tr'),
      bl: make('bl'),
      br: make('br'),
    };
  });

  if (!page) {
    return (
      <View className="flex-1 items-center justify-center bg-night">
        <Text className="text-white">Pagina non trovata</Text>
      </View>
    );
  }

  const apply = async () => {
    const b = boxRef.current;
    const r = rectRef.current;
    if (!b || !r) return;
    const crop = {
      originX: Math.max(0, Math.round(r.x / b.scale)),
      originY: Math.max(0, Math.round(r.y / b.scale)),
      width: Math.round(r.w / b.scale),
      height: Math.round(r.h / b.scale),
    };
    crop.width = Math.min(crop.width, page.width - crop.originX);
    crop.height = Math.min(crop.height, page.height - crop.originY);

    const untouched = crop.originX === 0 && crop.originY === 0 && crop.width === page.width && crop.height === page.height;
    if (untouched) return router.back();

    setSaving(true);
    try {
      replacePage(page.id, await processImage(page.uri, { crop, id: page.id }));
      router.back();
    } catch (e) {
      Alert.alert('Ritaglio non riuscito', String(e));
      setSaving(false);
    }
  };

  const resetRect = () => box && updateRect({ x: 0, y: 0, w: box.w, h: box.h });

  return (
    <SafeAreaView className="flex-1 bg-night" edges={['top', 'bottom']}>
      <View className="flex-row items-center justify-between px-[18px] py-3.5">
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Text className="text-[15px] text-white/85">Annulla</Text>
        </Pressable>
        <Text className="text-[17px] font-bold text-white">Ritaglia</Text>
        <Pressable onPress={resetRect} hitSlop={8}>
          <Text className="text-[15px] text-white/85">Reimposta</Text>
        </Pressable>
      </View>

      <View className="m-6 flex-1" onLayout={onLayout}>
        {box && (
          <View className="absolute" style={{ left: box.ox, top: box.oy, width: box.w, height: box.h }}>
            <Image source={{ uri: page.uri }} className="absolute inset-0" resizeMode="stretch" />
            {rect && (
              <>
                {/* Oscuramento esterno al ritaglio */}
                <View className={SHADE} style={{ left: 0, top: 0, right: 0, height: rect.y }} />
                <View className={SHADE} style={{ left: 0, right: 0, top: rect.y + rect.h, bottom: 0 }} />
                <View className={SHADE} style={{ left: 0, top: rect.y, width: rect.x, height: rect.h }} />
                <View className={SHADE} style={{ left: rect.x + rect.w, right: 0, top: rect.y, height: rect.h }} />

                <View
                  {...responders.move.panHandlers}
                  className="absolute border-2 border-white"
                  style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
                >
                  <View className="absolute bottom-0 left-1/3 top-0 w-px bg-white/50" />
                  <View className="absolute bottom-0 left-2/3 top-0 w-px bg-white/50" />
                  <View className="absolute left-0 right-0 top-1/3 h-px bg-white/50" />
                  <View className="absolute left-0 right-0 top-2/3 h-px bg-white/50" />
                </View>

                {CORNERS.map((c) => {
                  const cx = c === 'tl' || c === 'bl' ? rect.x : rect.x + rect.w;
                  const cy = c === 'tl' || c === 'tr' ? rect.y : rect.y + rect.h;
                  return (
                    <View
                      key={c}
                      {...responders[c].panHandlers}
                      hitSlop={12}
                      className="absolute h-9 w-9 items-center justify-center"
                      style={{ left: cx - HANDLE / 2, top: cy - HANDLE / 2 }}
                    >
                      <View className="h-[22px] w-[22px] rounded-full border-[3px] border-white bg-accent" />
                    </View>
                  );
                })}
              </>
            )}
          </View>
        )}
      </View>

      <Text className="mb-3 text-center text-[13px] text-white/70">
        Trascina gli angoli per adattare il ritaglio al documento
      </Text>

      <Pressable
        onPress={apply}
        disabled={saving}
        className="mx-4 mb-3 h-14 items-center justify-center rounded-lg bg-accent active:scale-[0.98]"
      >
        {saving ? <ActivityIndicator color="#fff" /> : <Text className="text-[17px] font-bold text-white">Applica</Text>}
      </Pressable>
    </SafeAreaView>
  );
}

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

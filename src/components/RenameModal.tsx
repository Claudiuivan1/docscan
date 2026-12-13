import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { colors } from '../lib/theme';

type Props = {
  visible: boolean;
  initial: string;
  title: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: (value: string) => void;
};

export function RenameModal(props: Props) {
  return (
    <Modal visible={props.visible} transparent animationType="fade" onRequestClose={props.onCancel}>
      {/* La key reinizializza il campo ogni volta che il dialogo si apre */}
      <Body key={`${props.visible}-${props.initial}`} {...props} />
    </Modal>
  );
}

function Body({ initial, title, confirmLabel = 'Salva', onCancel, onConfirm }: Props) {
  const [value, setValue] = useState(initial);
  const valid = value.trim().length > 0;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 justify-center bg-black/45 p-6"
    >
      <Pressable className="absolute inset-0" onPress={onCancel} />
      <View className="gap-4 rounded-lg bg-surface p-5">
        <Text className="text-lg font-bold text-ink">{title}</Text>
        <TextInput
          value={value}
          onChangeText={setValue}
          autoFocus
          selectTextOnFocus
          placeholder="Nome del documento"
          placeholderTextColor={colors.inkSoft}
          returnKeyType="done"
          onSubmitEditing={() => valid && onConfirm(value)}
          className="rounded-md border border-line bg-paper px-3.5 py-3 text-base text-ink"
        />
        <View className="flex-row justify-end gap-2">
          <Pressable onPress={onCancel} className="rounded-md px-4 py-3">
            <Text className="text-[15px] font-semibold text-ink">Annulla</Text>
          </Pressable>
          <Pressable
            disabled={!valid}
            onPress={() => onConfirm(value)}
            className={`rounded-md bg-accent px-4 py-3 ${valid ? '' : 'opacity-40'}`}
          >
            <Text className="text-[15px] font-semibold text-white">{confirmLabel}</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

// app/chat/index.tsx - AI Style Chat
import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import Animated, { FadeIn, FadeInDown, Easing } from 'react-native-reanimated';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { requestCameraPermission, requestMediaLibraryPermission } from '../../services/imageUtils';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Camera,
  GalleryIcon as ImageIcon,
  SendIcon as PaperPlaneTilt,
  Sparkle,
} from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius, spacing } from '../../theme/spacing';
import { GlassInput } from '../../components/ui';
import { ChatBubble, ChatBubbleShimmer } from '../../components/chat/ChatBubble';
import { useStore } from '../../store/useStore';
import type { ChatMessage, ProductMatch } from '../../store/useStore';
import { getAuthToken } from '../../services/storage';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

const QUICK_PROMPTS = [
  'What goes with this outfit?',
  'Suggest a festive look',
  'Find me something like this under £50',
  'What Khaadi pieces match this?',
];

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { chatMessages, addChatMessage, incrementChatSessionCount } = useStore();
  const [inputText, setInputText] = useState('');
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const listRef = useRef<any>(null);

  const sendMessage = useCallback(async (text: string, imageBase64?: string) => {
    if (!text.trim() && !imageBase64) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: text || undefined,
      imageUri: pendingImage || undefined,
      createdAt: new Date().toISOString(),
    };
    addChatMessage(userMsg);
    setInputText('');
    setPendingImage(null);
    setIsLoading(true);
    incrementChatSessionCount();

    try {
      const token = getAuthToken();
      const res = await fetch(`${BACKEND_URL}/api/chat/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ text, image_base64: imageBase64 }),
      });
      const data = await res.json();

      const aiMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        products: data.products || [],
        createdAt: new Date().toISOString(),
      };
      addChatMessage(aiMsg);
    } catch {
      const fallbackMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: "I couldn't connect to the style server right now. Try again in a moment!",
        createdAt: new Date().toISOString(),
      };
      addChatMessage(fallbackMsg);
    } finally {
      setIsLoading(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [pendingImage]);

  const pickImage = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const hasPermission = await requestMediaLibraryPermission();
    if (!hasPermission) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      setPendingImage(result.assets[0].uri);
      sendMessage('', result.assets[0].base64 || undefined);
    }
  };

  const takePhoto = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) return;
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: 'images',
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      setPendingImage(result.assets[0].uri);
      sendMessage('', result.assets[0].base64 || undefined);
    }
  };

  const renderItem = useCallback(({ item, index }: { item: ChatMessage; index: number }) => (
    <ChatBubble message={item} index={index} />
  ), []);

  const isEmpty = chatMessages.length === 0;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <Animated.View
        entering={FadeInDown.duration(320).easing(Easing.out(Easing.cubic))}
        style={[styles.header, { paddingTop: insets.top + 12 }]}
      >
        <Pressable
          style={styles.backBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.back();
          }}
        >
          <ArrowLeft size={22} color={colors.text.primary} />
        </Pressable>
        <View style={styles.headerCenter}>
          <View style={styles.aiDot} />
          <Text style={styles.headerTitle}>Style AI</Text>
        </View>
        <View style={styles.backBtn} />
      </Animated.View>

      {/* Messages */}
      {isEmpty ? (
        <Animated.View entering={FadeIn.delay(200).duration(320).easing(Easing.out(Easing.cubic))} style={styles.emptyState}>
          <View style={styles.aiOrb}>
            <Sparkle size={32} color={colors.accent.primary} weight="fill" />
          </View>
          <Text style={styles.emptyTitle}>Your Style AI</Text>
          <Text style={styles.emptySubtitle}>
            Share a photo or describe a look — I'll find matching pieces from Khaadi, Sapphire, and more.
          </Text>
          <View style={styles.quickPromptsGrid}>
            {QUICK_PROMPTS.map((p) => (
              <Pressable
                key={p}
                style={styles.quickPrompt}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  sendMessage(p);
                }}
              >
                <Text style={styles.quickPromptText}>{p}</Text>
              </Pressable>
            ))}
          </View>
        </Animated.View>
      ) : (
        <FlashList
          ref={listRef}
          data={chatMessages}
          renderItem={renderItem}
          keyExtractor={(item: ChatMessage) => item.id}
          // @ts-ignore
          estimatedItemSize={80}
          contentContainerStyle={{ paddingTop: 12, paddingBottom: 16 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={isLoading ? <ChatBubbleShimmer /> : null}
        />
      )}

      {/* Input */}
      <View style={[styles.inputBar, { paddingBottom: insets.bottom + 8 }]}>
        <Pressable style={styles.mediaBtn} onPress={takePhoto}>
          <Camera size={20} color={colors.text.tertiary} />
        </Pressable>
        <Pressable style={styles.mediaBtn} onPress={pickImage}>
          <ImageIcon size={20} color={colors.text.tertiary} />
        </Pressable>
        <GlassInput
          containerStyle={styles.textInput}
          placeholder="Describe a look or share a photo..."
          value={inputText}
          onChangeText={setInputText}
          onSubmitEditing={() => sendMessage(inputText)}
          returnKeyType="send"
          multiline
        />
        <Pressable
          style={[styles.sendBtn, (!inputText.trim() && !isLoading) && styles.sendBtnDisabled]}
          onPress={() => sendMessage(inputText)}
          disabled={!inputText.trim() || isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <PaperPlaneTilt size={18} color="#FFF" weight="fill" />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.card.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  aiDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.semantic.success,
  },
  headerTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 16,
  },
  aiOrb: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.accent.muted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    ...typography.displaySmall,
    color: colors.text.primary,
  },
  emptySubtitle: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  quickPromptsGrid: {
    width: '100%',
    gap: 8,
    marginTop: 8,
  },
  quickPrompt: {
    backgroundColor: colors.glass.bg,
    borderWidth: 1,
    borderColor: colors.glass.border,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  quickPromptText: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingTop: 10,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.card.border,
    backgroundColor: colors.bg.primary,
  },
  mediaBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
    backgroundColor: colors.bg.tertiary,
    marginBottom: 1,
  },
  textInput: {
    flex: 1,
    maxHeight: 120,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 1,
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
});

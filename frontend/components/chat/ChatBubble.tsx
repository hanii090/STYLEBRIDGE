// components/chat/ChatBubble.tsx
import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import Animated, { FadeInUp, Easing } from 'react-native-reanimated';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius, spacing } from '../../theme/spacing';
import { ProductCard } from '../translate/ProductCard';
import { ShimmerLoader } from '../ui';
import type { ChatMessage } from '../../store/useStore';

interface ChatBubbleProps {
  message: ChatMessage;
  index: number;
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({ message, index }) => {
  const isUser = message.role === 'user';

  return (
    <Animated.View
      entering={FadeInUp.delay(index * 40).duration(320).easing(Easing.out(Easing.cubic))}
      style={[styles.container, isUser ? styles.containerUser : styles.containerAI]}
    >
      {!isUser && (
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>✦</Text>
        </View>
      )}

      <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAI]}>
        {/* User image */}
        {message.imageUri && (
          <Image source={{ uri: message.imageUri }} style={styles.attachedImage} resizeMode="cover" />
        )}

        {/* Text */}
        {message.text ? (
          <Text style={[styles.text, isUser ? styles.textUser : styles.textAI]}>
            {message.text}
          </Text>
        ) : null}

        {/* Product matches */}
        {message.products && message.products.length > 0 && (
          <View style={styles.productsContainer}>
            {message.products.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </View>
        )}
      </View>
    </Animated.View>
  );
};

export const ChatBubbleShimmer: React.FC = () => (
  <View style={[styles.container, styles.containerAI]}>
    <View style={styles.avatar}>
      <Text style={styles.avatarText}>✦</Text>
    </View>
    <View style={[styles.bubble, styles.bubbleAI, styles.shimmerBubble]}>
      <ShimmerLoader height={14} style={{ marginBottom: 6 }} />
      <ShimmerLoader height={14} width="70%" style={{ marginBottom: 6 }} />
      <ShimmerLoader height={14} width="50%" />
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginVertical: 4,
    paddingHorizontal: 16,
    alignItems: 'flex-end',
    gap: 8,
  },
  containerUser: {
    flexDirection: 'row-reverse',
  },
  containerAI: {
    flexDirection: 'row',
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.accent.muted,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
    marginBottom: 2,
  },
  avatarText: {
    fontSize: 12,
    color: colors.accent.primary,
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: radius.xl,
    padding: 12,
    gap: 8,
  },
  bubbleUser: {
    backgroundColor: colors.accent.primary,
    borderBottomRightRadius: 4,
  },
  bubbleAI: {
    backgroundColor: colors.card.bg,
    borderWidth: 1,
    borderColor: colors.card.border,
    borderBottomLeftRadius: 4,
  },
  shimmerBubble: {
    minWidth: 180,
    paddingVertical: 16,
  },
  text: {
    ...typography.bodyMedium,
    lineHeight: 20,
  },
  textUser: {
    color: '#FFF',
  },
  textAI: {
    color: colors.text.primary,
  },
  attachedImage: {
    width: '100%',
    height: 180,
    borderRadius: radius.lg,
  },
  productsContainer: {
    gap: 4,
    marginTop: 4,
  },
});

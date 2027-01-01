import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, useColors } from '@/constants/theme';

/** Animated aurora backdrop: three slow drifting glows over a deep gradient. */
export function GlassBackground() {
  const colors = useColors();
  const a = useRef(new Animated.Value(0)).current;
  const b = useRef(new Animated.Value(0)).current;
  const c = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = (v: Animated.Value, duration: number, delay = 0) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, {
            toValue: 1,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(v, {
            toValue: 0,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      );
    const l1 = loop(a, 9000);
    const l2 = loop(b, 12000, 800);
    const l3 = loop(c, 15000, 1600);
    l1.start();
    l2.start();
    l3.start();
    return () => {
      l1.stop();
      l2.stop();
      l3.stop();
    };
  }, [a, b, c]);

  const drift = (v: Animated.Value, x: number, y: number) => ({
    transform: [
      { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, x] }) },
      { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, y] }) },
      { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] }) },
    ],
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={['#04121A', '#062A33', '#04121A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View
        style={[
          styles.blob,
          { backgroundColor: colors.glowA, top: -80, left: -60 },
          drift(a, 60, 80),
        ]}
      />
      <Animated.View
        style={[
          styles.blob,
          { backgroundColor: colors.glowB, top: 220, right: -100 },
          drift(b, -70, 60),
        ]}
      />
      <Animated.View
        style={[
          styles.blob,
          { backgroundColor: colors.glowC, bottom: -120, left: 40 },
          drift(c, 50, -70),
        ]}
      />
    </View>
  );
}

/** Frosted glass surface with rounded corners. */
export function GlassCard({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.glass,
        { backgroundColor: colors.card, borderColor: colors.border },
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  blob: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    opacity: 0.35,
  },
  glass: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: 16,
    overflow: 'hidden',
  },
});

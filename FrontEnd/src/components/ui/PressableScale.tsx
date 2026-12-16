import type { ReactNode } from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { Motion } from "@/theme";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableScaleProps = Omit<PressableProps, "style" | "children"> & {
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  /** Échelle quand le doigt est posé (0.95 par défaut, voir Motion.pressScale). */
  scaleTo?: number;
  /**
   * Accepté uniquement pour pouvoir remplacer un TouchableOpacity sans toucher aux props
   * existantes : l'effet d'enfoncement remplace l'effet de transparence.
   */
  activeOpacity?: number;
};

/**
 * Remplaçant de TouchableOpacity : le bouton "s'enfonce" légèrement (scale ~0.95)
 * pendant l'appui, avec un petit ressort au relâchement.
 * Mêmes props que Pressable (onPress, disabled, hitSlop…), donc même comportement.
 * Avec "Réduire les animations" activé, l'échelle change instantanément, sans ressort.
 */
export default function PressableScale({
  style,
  children,
  scaleTo = Motion.pressScale,
  activeOpacity: _activeOpacity,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(event) => {
        scale.value = withSpring(scaleTo, { ...Motion.spring, reduceMotion: Motion.reduceMotion });
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        scale.value = withSpring(1, { ...Motion.spring, reduceMotion: Motion.reduceMotion });
        onPressOut?.(event);
      }}
      style={[style, animatedStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}

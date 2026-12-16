import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { enterAnimation } from "@/theme";

type RevealProps = {
  /** Position du bloc dans l'écran : chaque cran ajoute ~60 ms de décalage. */
  index?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/**
 * Fait apparaître son contenu (fondu + légère montée) à l'ouverture de l'écran.
 * Envelopper les cartes avec des `index` croissants donne l'effet "les unes après les autres".
 * L'animation ne joue qu'au montage : un simple rechargement des données ne la rejoue pas.
 * Avec "Réduire les animations" activé, le contenu s'affiche directement.
 */
export default function Reveal({ index = 0, style, children }: RevealProps) {
  return (
    <Animated.View entering={enterAnimation(index)} style={style}>
      {children}
    </Animated.View>
  );
}

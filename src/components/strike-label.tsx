import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View, type TextLayoutEvent } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { STRIKE_EASING, STRIKE_MS } from "@/lib/motion";
import { useTheme, type Theme } from "@/theme";

type StrikeLabelProps = { label: string; isStruck: boolean };

// Le nom d'un article : coché, un trait le barre de gauche à droite, et le texte s'estompe.
// Sur une ligne (le trait suit la largeur du texte) ; un nom trop long est coupé par « … ».
// Le trait se place au milieu des minuscules, mesuré sur le texte affiché : sur Android, la
// boîte du texte a une marge de police en haut et en bas, et son milieu tombait sous les
// lettres (le nom avait l'air souligné, retour du 30/11).
export function StrikeLabel({ label, isStruck }: StrikeLabelProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  // Démarre à l'état affiché : un article déjà pris est barré d'emblée, sans animation.
  const progress = useSharedValue(isStruck ? 1 : 0);
  // Le trait ne se dessine que quand on coche ou décoche (animation sur le thread de l'UI).
  useEffect(() => {
    progress.set(withTiming(isStruck ? 1 : 0, { duration: STRIKE_MS, easing: STRIKE_EASING }));
  }, [isStruck, progress]);
  const line = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.value }] }));
  // Hauteur du trait depuis le haut de la boîte ; null : pas encore mesuré (le milieu).
  const [lineTop, setLineTop] = useState<number | null>(null);

  function handleTextLayout(event: TextLayoutEvent) {
    const [first] = event.nativeEvent.lines;
    if (!first) return;
    // Ligne de base moins la moitié de la hauteur des minuscules ; sans ces mesures (web),
    // le milieu de la ligne.
    const top =
      first.ascender > 0 && first.xHeight > 0
        ? first.y + first.ascender - first.xHeight / 2
        : first.y + first.height / 2;
    setLineTop(Math.round(top - LINE_HEIGHT / 2));
  }

  return (
    <View style={styles.wrap}>
      <Text
        style={[styles.label, isStruck && styles.labelStruck]}
        numberOfLines={1}
        onTextLayout={handleTextLayout}
      >
        {label}
      </Text>
      <Animated.View
        style={[styles.line, lineTop !== null && { top: lineTop }, line]}
        pointerEvents="none"
      />
    </View>
  );
}

const LINE_HEIGHT = 2;

function createStyles({ colors, fontSize }: Theme) {
  return StyleSheet.create({
    wrap: { flexShrink: 1, justifyContent: "center" },
    label: { color: colors.text, fontSize: fontSize.body, fontWeight: "600" },
    labelStruck: { color: colors.textMuted },
    line: {
      position: "absolute",
      left: 0,
      right: 0,
      top: "50%",
      height: LINE_HEIGHT,
      borderRadius: 1,
      backgroundColor: colors.textMuted,
      transformOrigin: "left",
    },
  });
}

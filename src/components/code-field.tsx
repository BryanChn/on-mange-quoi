import { useMemo, useState } from "react";
import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { useTheme, type Theme } from "@/theme";

export const CODE_LENGTH = 6;

type CodeFieldProps = Pick<TextInputProps, "editable" | "onSubmitEditing"> & {
  label: string;
  value: string;
  onChangeCode: (code: string) => void;
  error?: string | null;
};

// Code de connexion : une case par chiffre. Un seul vrai champ, transparent, est posé sur les
// cases : le code se colle en une fois et le téléphone peut le proposer, ce que six champs
// séparés casseraient.
export function CodeField({ label, value, onChangeCode, error, ...inputProps }: CodeFieldProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [isFocused, setIsFocused] = useState(false);
  const activeIndex = Math.min(value.length, CODE_LENGTH - 1);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View>
        {/* Décor : le lecteur d'écran lit le vrai champ, pas les cases. */}
        <View style={styles.cells} aria-hidden importantForAccessibility="no-hide-descendants">
          {Array.from({ length: CODE_LENGTH }, (_, index) => (
            <View
              key={index}
              style={[
                styles.cell,
                isFocused && index === activeIndex ? styles.cellActive : null,
                error ? styles.cellError : null,
              ]}
            >
              <Text style={styles.digit} maxFontSizeMultiplier={1.3}>
                {value[index] ?? ""}
              </Text>
            </View>
          ))}
        </View>
        {/* Texte transparent plutôt qu'opacity 0 : TalkBack ignore une vue invisible. */}
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={(text) => onChangeCode(text.replace(/\D/g, "").slice(0, CODE_LENGTH))}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          caretHidden
          selectionColor="transparent"
          underlineColorAndroid="transparent"
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={styles.input}
          {...inputProps}
        />
      </View>
      {error ? (
        <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="assertive">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

function createStyles({ colors, spacing, radius, fonts, fontSize }: Theme) {
  return StyleSheet.create({
    container: { gap: spacing.sm },
    label: { color: colors.text, fontSize: fontSize.small, fontWeight: "600" },
    cells: { flexDirection: "row", gap: spacing.sm },
    cell: {
      flex: 1,
      height: 56,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1.5,
      borderColor: colors.inputBorder,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
    },
    cellActive: { borderColor: colors.primary, borderWidth: 2 },
    cellError: { borderColor: colors.danger },
    digit: { color: colors.text, fontFamily: fonts.displayBold, fontSize: 26, lineHeight: 34 },
    input: {
      ...StyleSheet.absoluteFill,
      color: "transparent",
      backgroundColor: "transparent",
    },
    error: { color: colors.danger, fontSize: fontSize.small },
  });
}

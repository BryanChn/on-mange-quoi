import { useMemo } from "react";
import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { useTheme, type Theme } from "@/theme";

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string | null;
};

// Champ de saisie avec son libellé visible et son message d'erreur.
export function TextField({ label, error, style, ...inputProps }: TextFieldProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.colors.placeholder}
        style={[
          styles.input,
          inputProps.multiline ? styles.inputMultiline : null,
          error ? styles.inputError : null,
          style,
        ]}
        {...inputProps}
      />
      {error ? (
        <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="assertive">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

function createStyles({ colors, spacing, radius, control, fontSize }: Theme) {
  return StyleSheet.create({
    container: { gap: spacing.sm },
    label: { color: colors.text, fontSize: fontSize.small, fontWeight: "600" },
    input: {
      height: control.lg,
      borderWidth: 1.5,
      borderColor: colors.inputBorder,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      paddingHorizontal: spacing.lg,
      // Android ajoute sa propre marge verticale : dans une hauteur fixe, elle coupait les
      // grands caractères (grand texte du téléphone compris).
      paddingVertical: 0,
      fontSize: fontSize.body,
      color: colors.text,
    },
    // Plusieurs lignes : le champ grandit avec le texte, qui commence en haut.
    inputMultiline: {
      height: undefined,
      minHeight: control.lg * 2,
      paddingVertical: spacing.md,
      textAlignVertical: "top",
    },
    inputError: { borderColor: colors.danger },
    error: { color: colors.danger, fontSize: fontSize.small },
  });
}

import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { ListCard, ListRow } from "@/components/list";
import { PrimaryButton } from "@/components/primary-button";
import { TextField } from "@/components/text-field";
import { hapticAdded, hapticReject } from "@/lib/haptics";
import { errorHint, reportContent } from "@/lib/moderation";
import {
  moderationErrorMessage,
  REPORT_DETAILS_MAX,
  REPORT_REASONS,
  type ReportReason,
  type ReportTarget,
} from "@/lib/moderation-rules";
import { failureMessage } from "@/lib/network-errors";
import { useBottomInset } from "@/lib/use-bottom-inset";
import { useTheme, type Theme } from "@/theme";

// Signaler un membre ou une recette d'un foyer (exigé par Google Play pour le contenu des
// utilisateurs). Le signalement part vers le développeur, la personne n'est pas prévenue.
export default function Report() {
  const { groupId, target, targetId, name } = useLocalSearchParams<{
    groupId: string;
    target: ReportTarget;
    targetId: string;
    name: string;
  }>();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const bottomInset = useBottomInset();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [step, setStep] = useState<"form" | "sending" | "sent">("form");
  const [error, setError] = useState<string | null>(null);

  const subject = target === "recipe" ? `la recette « ${name} »` : name;

  async function handleSend() {
    if (!reason) {
      setError("Choisis une raison.");
      return;
    }
    setError(null);
    setStep("sending");
    try {
      await reportContent({ groupId, target, targetId, reason, details });
      hapticAdded();
      setStep("sent");
    } catch (cause) {
      hapticReject();
      setStep("form");
      setError(
        moderationErrorMessage(errorHint(cause)) ??
          failureMessage("Le signalement n’est pas parti", cause),
      );
    }
  }

  if (step === "sent") {
    return (
      <View style={[styles.content, styles.sent]}>
        <Text style={styles.title} accessibilityRole="header">
          Merci, c’est envoyé
        </Text>
        <Text style={styles.subtitle}>
          Le développeur de l’app regarde chaque signalement sous 48 h.
          {target === "member"
            ? " Si tu es responsable du foyer, tu peux aussi retirer cette personne depuis Membres."
            : ""}
        </Text>
        <PrimaryButton label="Retour" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: bottomInset + theme.spacing.xl }]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          Signaler {subject}
        </Text>
        <Text style={styles.subtitle}>
          Ton signalement va au développeur de l’app, qui le regarde sous 48 h.{" "}
          {target === "recipe" ? "Personne" : name} n’est pas prévenu.
        </Text>
      </View>

      <ListCard>
        {REPORT_REASONS.map((option) => (
          <ListRow
            key={option.value}
            icon={reason === option.value ? "check-circle" : "circle"}
            label={option.label}
            onPress={() => setReason(option.value)}
            accessibilityLabel={`${option.label}${reason === option.value ? ", choisi" : ""}`}
          />
        ))}
      </ListCard>

      <TextField
        label="Ce qui s’est passé (facultatif)"
        value={details}
        onChangeText={(text) => setDetails(text.slice(0, REPORT_DETAILS_MAX))}
        multiline
        placeholder="Quelques mots pour comprendre"
        editable={step !== "sending"}
      />

      {error ? (
        <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="assertive">
          {error}
        </Text>
      ) : null}
      <PrimaryButton
        label="Envoyer le signalement"
        onPress={handleSend}
        isLoading={step === "sending"}
      />
    </ScrollView>
  );
}

function createStyles({ colors, spacing, fonts, fontSize }: Theme) {
  return StyleSheet.create({
    content: { padding: spacing.lg, paddingTop: spacing.xl, gap: spacing.lg },
    sent: { flex: 1, justifyContent: "center" },
    header: { gap: spacing.xs },
    title: { color: colors.text, fontFamily: fonts.displayBold, fontSize: fontSize.heading },
    subtitle: { color: colors.textMuted, fontSize: fontSize.small, lineHeight: 20 },
    error: { color: colors.danger, fontSize: fontSize.small },
  });
}

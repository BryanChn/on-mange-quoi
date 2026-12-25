import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";

import { ListCard, ListRow } from "@/components/list";
import { ErrorScreen, LoadingScreen } from "@/components/status-screens";
import { fetchGroup, type GroupDetail } from "@/lib/groups";
import { hapticReject } from "@/lib/haptics";
import { errorHint, removeMember } from "@/lib/moderation";
import { moderationErrorMessage } from "@/lib/moderation-rules";
import { failureMessage, loadErrorMessage } from "@/lib/network-errors";
import { getUserId } from "@/lib/supabase";
import { useBottomInset } from "@/lib/use-bottom-inset";
import { useTheme, type Theme } from "@/theme";

// Les membres d'un foyer : signaler quelqu'un (tout le monde), le retirer du foyer (le
// responsable seulement ; le code d'invitation change pour qu'il ne revienne pas).
export default function Members() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const bottomInset = useBottomInset();
  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    Promise.all([fetchGroup(groupId), getUserId()]).then(([detail, id]) => {
      setGroup(detail);
      setUserId(id);
    }, setLoadError);
  }, [groupId]);

  // Au retour de Signaler aussi : la liste a pu changer entre-temps.
  useFocusEffect(load);

  if (loadError && !group) {
    return (
      <ErrorScreen
        title="On n’arrive pas à ouvrir les membres"
        message={loadErrorMessage(loadError)}
        onRetry={() => {
          setLoadError(null);
          load();
        }}
      />
    );
  }
  if (!group || !userId) return <LoadingScreen />;

  const isOwner = group.owner_id === userId;
  const selected = group.members.find((member) => member.id === selectedId) ?? null;

  function openReport(memberId: string, name: string) {
    router.push({
      pathname: "/signaler",
      params: { groupId, target: "member", targetId: memberId, name },
    });
  }

  function confirmRemove(memberId: string, name: string) {
    Alert.alert(
      `Retirer ${name} du foyer ?`,
      "Ses plats et ses recettes restent au foyer. Le code d’invitation change : l’ancien ne marchera plus.",
      [
        { text: "Annuler", style: "cancel" },
        { text: "Retirer", style: "destructive", onPress: () => handleRemove(memberId, name) },
      ],
    );
  }

  async function handleRemove(memberId: string, name: string) {
    setError(null);
    setIsRemoving(true);
    try {
      const newCode = await removeMember(groupId, memberId);
      setSelectedId(null);
      setNotice(`${name} ne fait plus partie du foyer. Nouveau code d’invitation : ${newCode}.`);
      load();
    } catch (cause) {
      hapticReject();
      setError(
        moderationErrorMessage(errorHint(cause)) ??
          failureMessage(`Le retrait de ${name} n’a pas marché`, cause),
      );
    } finally {
      setIsRemoving(false);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: bottomInset + theme.spacing.xl }]}
    >
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          Membres de {group.name}
        </Text>
        <Text style={styles.subtitle}>
          {isOwner
            ? "Touche quelqu’un pour le signaler ou le retirer du foyer."
            : "Touche quelqu’un pour le signaler au développeur de l’app."}
        </Text>
      </View>

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      <ListCard>
        {group.members.map((member) => {
          const isMe = member.id === userId;
          const roles = [
            member.id === group.owner_id ? "Responsable" : null,
            isMe ? "toi" : null,
          ].filter(Boolean);
          return (
            <ListRow
              key={member.id}
              icon="user"
              label={member.name}
              subtitle={roles.length > 0 ? roles.join(" · ") : undefined}
              hasChevron={!isMe}
              isDisabled={isMe}
              onPress={() => setSelectedId(member.id === selectedId ? null : member.id)}
            />
          );
        })}
      </ListCard>

      {selected ? (
        <View style={styles.actions}>
          <Text style={styles.actionsTitle} accessibilityRole="header">
            {selected.name}
          </Text>
          <ListCard>
            <ListRow
              icon="flag"
              label={`Signaler ${selected.name}`}
              hasChevron
              onPress={() => openReport(selected.id, selected.name)}
            />
            {isOwner ? (
              <ListRow
                icon="user-x"
                label={`Retirer ${selected.name} du foyer`}
                variant="danger"
                isDisabled={isRemoving}
                onPress={() => confirmRemove(selected.id, selected.name)}
              />
            ) : null}
          </ListCard>
        </View>
      ) : null}

      {error ? (
        <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="assertive">
          {error}
        </Text>
      ) : null}
    </ScrollView>
  );
}

function createStyles({ colors, spacing, fonts, fontSize }: Theme) {
  return StyleSheet.create({
    content: { padding: spacing.lg, paddingTop: spacing.xl, gap: spacing.lg },
    header: { gap: spacing.xs },
    title: { color: colors.text, fontFamily: fonts.displayBold, fontSize: fontSize.heading },
    subtitle: { color: colors.textMuted, fontSize: fontSize.small, lineHeight: 20 },
    notice: { color: colors.text, fontSize: fontSize.small, lineHeight: 20 },
    actions: { gap: spacing.sm },
    actionsTitle: { color: colors.textMuted, fontSize: fontSize.small, fontWeight: "600" },
    error: { color: colors.danger, fontSize: fontSize.small },
  });
}

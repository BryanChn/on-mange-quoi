import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { Stack, router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { LayoutAnimationConfig } from "react-native-reanimated";

import { useBottomInset } from "@/lib/use-bottom-inset";

import { AisleSection } from "@/components/aisle-section";
import { Avatar } from "@/components/avatar";
import { HeaderButton } from "@/components/header-button";
import { HelpButton, HelpCard } from "@/components/help-card";
import { PrimaryButton } from "@/components/primary-button";
import { ProgressRing } from "@/components/progress-ring";
import { ShoppingTripCard } from "@/components/shopping-trip-card";
import { SignatureCat } from "@/components/signature-cat";
import { ErrorScreen, LoadingScreen } from "@/components/status-screens";
import { StrikeLabel } from "@/components/strike-label";
import { TextButton } from "@/components/text-button";
import { fetchGroup } from "@/lib/groups";
import {
  hapticConfirm,
  hapticLongPress,
  hapticReject,
  hapticTick,
  hapticToggle,
} from "@/lib/haptics";
import type { Member } from "@/lib/members";
import { checkEntering, colorTransition } from "@/lib/motion";
import { failureMessage, loadErrorMessage } from "@/lib/network-errors";
import { useSession } from "@/lib/session";
import { useHelp } from "@/lib/use-help";
import {
  clearCheckedItems,
  endShoppingTrip,
  fetchActiveTrips,
  fetchAisleSettings,
  fetchShoppingList,
  setShoppingItemChecked,
  setShoppingItemImportant,
  startShoppingTrip,
  subscribeToShoppingList,
  type AisleSettings,
  type ShoppingTrip,
} from "@/lib/shopping";
import {
  AISLE_LABELS,
  byAddedOrder,
  capitalizeLabel,
  durationLabel,
  groupShoppingItems,
  shoppingRecap,
  tripToShow,
  type ShoppingItem,
} from "@/lib/shopping-rules";
import { useTheme, type Theme } from "@/theme";

type ListState = {
  groupName: string;
  items: ShoppingItem[];
  members: Map<string, Member>;
  // Qui est aux courses en ce moment (« Je pars faire les courses »).
  trips: ShoppingTrip[];
  // Les rayons retenus par le foyer et leur ordre.
  aisles: AisleSettings;
};

type PendingMap<T> = Map<string, { value: T; confirmedFor: number | null }>;

// La liste de courses d'un foyer, rangée par rayon (maquette du 27/11 :
// https://claude.ai/artifact/7mpAE8Dc6HmkNigkPi4GV3). Chaque rayon est un accordéon avec son
// avancement (« 2/5 ») ; terminé, il se replie avec une coche. Un toucher coche (le geste du
// magasin) ; ⋯ ou un appui long ouvre la fiche de l'article. L'ajout est en bas, sous le pouce.
// Tout le monde la voit bouger en direct.
export default function ShoppingListScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const bottomInset = useBottomInset();
  const { session } = useSession();
  const userId = session?.user.id;

  const [list, setList] = useState<ListState | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  // Pourquoi le chargement a échoué : le message dit la vraie cause.
  const [loadError, setLoadError] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  // Ce qui s'est passé sans erreur (« Lait était déjà pris : remis dans À acheter »).
  const [notice, setNotice] = useState<string | null>(null);
  const [isClearing, setIsClearing] = useState(false);
  const [isTripBusy, setIsTripBusy] = useState(false);
  // Coches et étoiles affichées dès le toucher, avant la réponse du serveur. confirmedFor : le
  // numéro du rechargement lancé après la confirmation ; la valeur en attente ne s'efface qu'à
  // son arrivée (sinon l'écran montrerait un instant l'état d'avant).
  const [pendingChecks, setPendingChecks] = useState<PendingMap<boolean>>(new Map());
  const [pendingStars, setPendingStars] = useState<PendingMap<boolean>>(new Map());
  // Les rayons repliés ou ouverts à la main ; sans choix, un rayon terminé est replié.
  const [openOverrides, setOpenOverrides] = useState<Map<string, boolean>>(new Map());
  const help = useHelp("courses");

  // Numéro du dernier chargement lancé : seule sa réponse a le droit de modifier l'écran.
  const latestRequestRef = useRef(0);

  const loadList = useCallback(() => {
    latestRequestRef.current += 1;
    const requestId = latestRequestRef.current;

    Promise.all([
      fetchGroup(groupId),
      fetchShoppingList(groupId),
      fetchActiveTrips(groupId),
      fetchAisleSettings(groupId),
    ]).then(
      ([group, items, trips, aisles]) => {
        if (latestRequestRef.current !== requestId) return;
        setList({
          groupName: group.name,
          items,
          members: new Map(group.members.map((member) => [member.id, member])),
          trips,
          aisles,
        });
        // Ce rechargement suit la confirmation de ces coches et étoiles : la liste fait foi.
        setPendingChecks((current) => withoutConfirmed(current, requestId));
        setPendingStars((current) => withoutConfirmed(current, requestId));
        setHasFailed(false);
      },
      (cause: unknown) => {
        if (latestRequestRef.current !== requestId) return;
        setLoadError(cause);
        setHasFailed(true);
      },
    );
  }, [groupId]);

  useFocusEffect(
    useCallback(() => {
      loadList();
      return subscribeToShoppingList(groupId, loadList);
    }, [groupId, loadList]),
  );

  if (hasFailed && !list) {
    return (
      <ErrorScreen
        title="On n’arrive pas à ouvrir la liste"
        message={loadErrorMessage(loadError)}
        onRetry={loadList}
      />
    );
  }
  if (!list) return <LoadingScreen />;

  // La liste telle qu'affichée : coches et étoiles en attente comprises, dans l'ordre d'ajout
  // (un article coché reste à sa place, barré : rien ne bouge sous le doigt).
  const items = list.items
    .map((item) => {
      let shown = item;
      const star = pendingStars.get(item.id)?.value;
      if (star !== undefined && star !== item.isImportant) shown = { ...shown, isImportant: star };
      const checked = pendingChecks.get(item.id)?.value;
      if (checked !== undefined && checked !== (item.checkedAt !== null)) {
        shown = checked
          ? { ...shown, checkedAt: new Date().toISOString(), checkedBy: userId ?? null }
          : { ...shown, checkedAt: null, checkedBy: null };
      }
      return shown;
    })
    .sort(byAddedOrder);
  const takenCount = items.filter((item) => item.checkedAt !== null).length;
  const toBuyCount = items.length - takenCount;
  const total = items.length;
  const groups = groupShoppingItems(items, list.aisles.order);
  const recap = shoppingRecap(items);

  const summary =
    total === 0
      ? "Rien à acheter pour l’instant"
      : toBuyCount === 0
        ? "Tout est pris, bravo !"
        : `${toBuyCount} à acheter${takenCount > 0 ? ` · ${takenCount} pris` : ""}`;

  function nameOf(profileId: string | null): string {
    if (profileId === null) return "quelqu’un";
    if (profileId === userId) return "toi";
    return list?.members.get(profileId)?.name ?? "quelqu’un";
  }

  async function handleStartTrip() {
    setError(null);
    setNotice(null);
    setIsTripBusy(true);
    try {
      const { isAnnounced } = await startShoppingTrip(groupId);
      hapticConfirm();
      // La nuit, ou un départ déjà annoncé il y a peu : le foyer n'est pas prévenu une fois de
      // plus, mais les ajouts arrivent quand même.
      setNotice(
        isAnnounced
          ? "Le foyer est prévenu. Ce qu’ils ajoutent t’arrive pendant 1 h."
          : "Ce que le foyer ajoute t’arrive pendant 1 h.",
      );
      loadList();
    } catch (cause) {
      hapticReject();
      setError(failureMessage("Le départ n’est pas passé", cause));
    } finally {
      setIsTripBusy(false);
    }
  }

  async function handleEndTrip() {
    setError(null);
    setNotice(null);
    setIsTripBusy(true);
    try {
      await endShoppingTrip(groupId);
      loadList();
    } catch (cause) {
      hapticReject();
      setError(failureMessage("Ce n’est pas passé", cause));
    } finally {
      setIsTripBusy(false);
    }
  }

  // Coche ou étoile : affichée tout de suite, confirmée par le serveur, effacée à l'arrivée du
  // rechargement suivant. Un échec remet l'état d'avant.
  async function applyOptimistic(
    setPending: (update: (current: PendingMap<boolean>) => PendingMap<boolean>) => void,
    itemId: string,
    value: boolean,
    save: () => Promise<void>,
    failure: string,
  ) {
    setError(null);
    setPending((current) => new Map(current).set(itemId, { value, confirmedFor: null }));
    try {
      await save();
      const nextRequest = latestRequestRef.current + 1;
      setPending((current) => {
        const pending = current.get(itemId);
        // Un autre toucher a pris le relais entre-temps : c'est lui qui compte.
        if (!pending || pending.value !== value) return current;
        return new Map(current).set(itemId, { value, confirmedFor: nextRequest });
      });
      loadList();
    } catch (cause) {
      hapticReject();
      setError(failureMessage(failure, cause));
      setPending((current) => {
        const next = new Map(current);
        next.delete(itemId);
        return next;
      });
    }
  }

  function handleToggle(item: ShoppingItem) {
    const checked = item.checkedAt === null;
    hapticToggle(checked);
    applyOptimistic(
      setPendingChecks,
      item.id,
      checked,
      () => setShoppingItemChecked(item.id, checked),
      "La coche n’est pas passée",
    );
  }

  function handleToggleStar(item: ShoppingItem) {
    const important = !item.isImportant;
    hapticTick();
    applyOptimistic(
      setPendingStars,
      item.id,
      important,
      () => setShoppingItemImportant(item, important),
      "L’étoile n’a pas été posée",
    );
  }

  // La fiche d'un article : une feuille native ; la liste se recharge en reprenant la main.
  function openItem(item: ShoppingItem) {
    router.push({
      pathname: "/courses/article",
      params: {
        itemId: item.id,
        groupId,
        label: item.label,
        quantity: item.quantity ?? "",
        aisle: item.aisle,
        important: item.isImportant ? "1" : "0",
      },
    });
  }

  async function handleClear() {
    setError(null);
    setIsClearing(true);
    try {
      await clearCheckedItems(groupId);
      loadList();
    } catch (cause) {
      hapticReject();
      setError(failureMessage("Les articles pris n’ont pas été retirés", cause));
    } finally {
      setIsClearing(false);
    }
  }

  function toggleSection(key: string, isOpen: boolean) {
    hapticTick();
    setOpenOverrides((current) => new Map(current).set(key, !isOpen));
  }

  function renderItem(item: ShoppingItem, index: number) {
    const isTaken = item.checkedAt !== null;
    const checker = item.checkedBy ? list?.members.get(item.checkedBy) : undefined;
    const description = [
      item.label,
      item.quantity,
      isTaken ? `pris par ${nameOf(item.checkedBy)}` : null,
    ]
      .filter(Boolean)
      .join(", ");

    return (
      <View key={item.id}>
        {index > 0 ? <View style={styles.separator} /> : null}
        <Pressable
          onPress={() => handleToggle(item)}
          // Toucher coche (le geste du magasin) ; appui long : la fiche, comme le bouton ⋯.
          onLongPress={() => {
            hapticLongPress();
            openItem(item);
          }}
          accessibilityRole="checkbox"
          accessibilityLabel={description}
          accessibilityState={{ checked: isTaken }}
          accessibilityActions={[{ name: "edit", label: "Modifier l’article" }]}
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === "edit") openItem(item);
          }}
          style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
        >
          <Animated.View
            style={[styles.checkbox, colorTransition, isTaken && styles.checkboxChecked]}
          >
            {isTaken ? (
              <Animated.View entering={checkEntering}>
                <Feather name="check" size={15} color={theme.colors.onPrimary} />
              </Animated.View>
            ) : null}
          </Animated.View>
          <StrikeLabel label={item.label} isStruck={isTaken} />
          <View style={styles.spacer} />
          {item.quantity ? <Text style={styles.quantity}>{item.quantity}</Text> : null}
          {isTaken ? (
            <Avatar
              name={checker?.name ?? nameOf(item.checkedBy)}
              avatar={checker?.avatar ?? null}
              photoPath={checker?.photoPath ?? null}
              size={22}
            />
          ) : (
            <Pressable
              onPress={() => handleToggleStar(item)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`${item.label} : indispensable`}
              accessibilityState={{ selected: item.isImportant }}
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            >
              <MaterialCommunityIcons
                name={item.isImportant ? "star" : "star-outline"}
                size={22}
                // Vide : la couleur du contour des cases, lisible en clair comme en sombre.
                color={item.isImportant ? theme.colors.star : theme.colors.inputBorder}
              />
            </Pressable>
          )}
          <Pressable
            onPress={() => openItem(item)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`Options de ${item.label}`}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            <Feather name="more-horizontal" size={20} color={theme.colors.textMuted} />
          </Pressable>
        </Pressable>
      </View>
    );
  }

  const trip = tripToShow(list.trips, userId);
  // Partir aux courses n'a de sens qu'à plusieurs, et s'il n'y a pas déjà un passage en cours.
  const canStartTrip = list.members.size >= 2 && trip === null;

  return (
    <View style={styles.screen}>
      {/* « Je vais aux courses » dans l'en-tête : une action du moment, pas une carte. */}
      <Stack.Screen
        options={{
          headerRight: canStartTrip
            ? () => (
                <HeaderButton
                  label={isTripBusy ? "…" : "Je vais aux courses"}
                  icon="shopping-bag"
                  onPress={() => {
                    if (!isTripBusy) handleStartTrip();
                  }}
                />
              )
            : undefined,
        }}
      />
      <ScrollView
        contentContainerStyle={[
          styles.container,
          // Le bas de la liste reste visible au-dessus du bouton « Ajouter ».
          // (le bouton : sa hauteur, sa marge sous lui, et de l'air au-dessus).
          { paddingBottom: bottomInset + theme.control.lg + theme.spacing.lg + theme.spacing.xl },
        ]}
      >
        <View style={styles.titleRow}>
          <View style={styles.titleText}>
            <View style={styles.titleLine}>
              <Text style={styles.title} accessibilityRole="header">
                Ma liste de courses
              </Text>
              {/* L'aide, à revoir quand on veut. */}
              {total > 0 && !help.isVisible ? <HelpButton onPress={help.show} /> : null}
            </View>
            <Text style={styles.subtitle}>
              {list.groupName} · {summary}
            </Text>
          </View>
          {total > 0 ? (
            <ProgressRing
              progress={takenCount / total}
              label={`${takenCount}/${total}`}
              accessibilityLabel={`${takenCount} pris sur ${total}`}
            />
          ) : null}
        </View>

        <ShoppingTripCard
          trips={list.trips}
          userId={userId}
          nameOf={(profileId) => list.members.get(profileId)?.name ?? "Quelqu’un"}
          isBusy={isTripBusy}
          onEnd={handleEndTrip}
        />

        {/* L'aide : affichée d'elle-même la première fois, puis par le « ? » du titre. Trois
              gestes, un par ligne, plutôt qu'un paragraphe. */}
        {help.isVisible && total > 0 ? (
          <HelpCard
            onClose={help.dismiss}
            lines={[
              { icon: "check-circle", text: "Touche un article pour le cocher" },
              {
                icon: "more-horizontal",
                text: "Ce bouton ou un appui long : modifier, changer de rayon",
              },
              { icon: "chevron-down", text: "Touche un rayon pour le replier" },
              { icon: "star", text: "L’étoile : en tête de liste, à chaque fois qu’il revient" },
            ]}
          />
        ) : null}

        {notice ? (
          <Text style={styles.notice} accessibilityLiveRegion="polite">
            {notice}
          </Text>
        ) : null}
        {error ? (
          <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="assertive">
            {error}
          </Text>
        ) : null}

        {total === 0 ? (
          <Text style={styles.emptyText}>
            La liste est vide. Touche « Ajouter » pour noter ce qui manque à la maison.
          </Text>
        ) : toBuyCount === 0 ? (
          // Tout est pris : le récap, puis on range la liste pour la prochaine fois.
          <View style={styles.recap} accessibilityLiveRegion="polite">
            <SignatureCat size={56} />
            <Text style={styles.recapTitle} accessibilityRole="header">
              Courses faites !
            </Text>
            <Text style={styles.recapSummary}>
              {recap.count > 1 ? `${recap.count} articles` : "1 article"}
              {recap.minutes !== null ? ` · ${durationLabel(recap.minutes)}` : ""}
            </Text>
            {/* Qui a pris quoi : seulement à plusieurs (« Toi : 14 » n'apprend rien). */}
            {recap.byPerson.length > 1 ? (
              <View style={styles.recapPeople}>
                {recap.byPerson.map(({ profileId, count }) => {
                  const member = profileId ? list.members.get(profileId) : undefined;
                  const name = capitalizeLabel(nameOf(profileId));
                  return (
                    <View
                      key={profileId ?? "inconnu"}
                      style={styles.recapPerson}
                      accessible
                      accessibilityLabel={`${name} : ${count} ${count > 1 ? "articles" : "article"}`}
                    >
                      <Avatar
                        name={member?.name ?? name}
                        avatar={member?.avatar ?? null}
                        photoPath={member?.photoPath ?? null}
                        size={28}
                      />
                      <Text style={styles.recapName}>{name}</Text>
                      <Text style={styles.recapCount}>{count}</Text>
                    </View>
                  );
                })}
              </View>
            ) : null}
            <PrimaryButton
              label="Ranger la liste"
              size="md"
              onPress={handleClear}
              isLoading={isClearing}
              style={styles.recapButton}
            />
            <Text style={styles.recapHint}>
              La liste repart à zéro ; ces articles reviendront dans « Souvent acheté ».
            </Text>
          </View>
        ) : null}

        {/* Pas d'animation d'entrée au premier affichage : seulement quand la liste bouge. */}
        <LayoutAnimationConfig skipEntering>
          <View style={styles.sections}>
            {groups.map((group) => {
              const groupTaken = group.items.filter((item) => item.checkedAt !== null).length;
              const isDone = groupTaken === group.items.length;
              const isOpen = openOverrides.get(group.key) ?? !isDone;
              return (
                <AisleSection
                  key={group.key}
                  aisle={group.key}
                  title={group.key === "important" ? "Indispensable" : AISLE_LABELS[group.key]}
                  takenCount={groupTaken}
                  total={group.items.length}
                  isOpen={isOpen}
                  onToggle={() => toggleSection(group.key, isOpen)}
                >
                  {group.items.map(renderItem)}
                </AisleSection>
              );
            })}
          </View>
        </LayoutAnimationConfig>

        {takenCount > 0 || toBuyCount > 0 ? (
          <View style={styles.footerLinks}>
            {/* Tout est pris : le récap a son bouton « Ranger la liste ». */}
            {takenCount > 0 && toBuyCount > 0 ? (
              <TextButton
                label={
                  takenCount > 1
                    ? `Retirer les ${takenCount} articles pris`
                    : "Retirer l’article pris"
                }
                onPress={handleClear}
                isDisabled={isClearing}
              />
            ) : null}
            <TextButton
              label="Ordre des rayons"
              onPress={() => router.push({ pathname: "/courses/rayons", params: { groupId } })}
            />
          </View>
        ) : null}
      </ScrollView>

      {/* Ajouter est un moment à part (maquette du 30/11) : en magasin, la liste garde tout
          l'écran ; le bouton flotte sous le pouce et ouvre la feuille d'ajout. */}
      <Pressable
        onPress={() => router.push({ pathname: "/courses/ajouter", params: { groupId } })}
        accessibilityRole="button"
        accessibilityLabel="Ajouter des articles"
        style={({ pressed }) => [
          styles.fab,
          { bottom: bottomInset + theme.spacing.lg },
          pressed && styles.pressed,
        ]}
      >
        <Feather name="plus" size={20} color={theme.colors.onPrimary} />
        <Text style={styles.fabLabel}>Ajouter</Text>
      </Pressable>
    </View>
  );
}

// Les valeurs en attente confirmées avant ce rechargement : la liste rechargée fait foi.
function withoutConfirmed<T>(pending: PendingMap<T>, requestId: number): PendingMap<T> {
  const done = [...pending].filter(
    ([, entry]) => entry.confirmedFor !== null && requestId >= entry.confirmedFor,
  );
  if (done.length === 0) return pending;
  const next = new Map(pending);
  for (const [id] of done) next.delete(id);
  return next;
}

function createStyles({ colors, spacing, radius, control, fonts, fontSize }: Theme) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
      paddingBottom: spacing.xl,
      gap: spacing.lg,
    },

    titleRow: { flexDirection: "row", alignItems: "flex-end", gap: spacing.md },
    titleText: { flex: 1, gap: spacing.xs },
    title: {
      color: colors.text,
      fontFamily: fonts.display,
      fontSize: fontSize.screenTitle,
      lineHeight: 34,
    },
    subtitle: { color: colors.textMuted, fontSize: fontSize.small },

    titleLine: { flexDirection: "row", alignItems: "center", gap: spacing.sm },

    sections: { gap: spacing.md },
    // Filet entre deux lignes, aligné sur le texte (marge 16 + case 26 + espace 12).
    separator: {
      position: "absolute",
      top: 0,
      left: 54,
      right: 0,
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
    },
    // Une ligne : toute la ligne coche, une grande cible d'une main dans le magasin.
    row: {
      minHeight: 54,
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      paddingLeft: spacing.lg,
      paddingRight: spacing.xs,
      paddingVertical: spacing.xs,
    },
    rowPressed: { backgroundColor: colors.surface2 },
    checkbox: {
      width: 26,
      height: 26,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: radius.pill,
      borderWidth: 2,
      borderColor: colors.inputBorder,
    },
    checkboxChecked: { borderColor: colors.primary, backgroundColor: colors.primary },
    spacer: { flex: 1 },
    quantity: { color: colors.textMuted, fontSize: fontSize.small, fontVariant: ["tabular-nums"] },
    iconButton: { width: 34, height: 34, alignItems: "center", justifyContent: "center" },

    // À gauche : le bouton « Ajouter » flotte à droite, les liens ne passent jamais dessous.
    footerLinks: { alignItems: "flex-start", gap: spacing.xs, paddingHorizontal: spacing.xs },
    // Le récap des courses faites : une carte, le chat, le bilan, puis « Ranger la liste ».
    recap: {
      alignItems: "center",
      gap: spacing.xs,
      padding: spacing.lg,
      borderRadius: radius.xl,
      backgroundColor: colors.surface,
    },
    recapTitle: { color: colors.text, fontFamily: fonts.displayBold, fontSize: fontSize.heading },
    recapSummary: {
      color: colors.textMuted,
      fontSize: fontSize.body,
      fontVariant: ["tabular-nums"],
    },
    recapPeople: { alignSelf: "stretch", gap: spacing.sm, marginTop: spacing.sm },
    recapPerson: { flexDirection: "row", alignItems: "center", gap: spacing.md },
    recapName: { flex: 1, color: colors.text, fontSize: fontSize.body },
    recapCount: {
      color: colors.text,
      fontSize: fontSize.body,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
    },
    recapButton: { alignSelf: "stretch", marginTop: spacing.md },
    recapHint: { color: colors.textMuted, fontSize: fontSize.small, textAlign: "center" },
    emptyText: {
      color: colors.textMuted,
      fontSize: fontSize.body,
      lineHeight: 24,
      paddingHorizontal: spacing.xs,
    },

    // Le bouton flottant (extended FAB) : en bas à droite, sous le pouce, au-dessus de la liste.
    fab: {
      position: "absolute",
      right: spacing.lg,
      // La taille de nos boutons principaux (48) : visible sans écraser la liste.
      height: control.lg,
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      paddingLeft: spacing.md,
      paddingRight: spacing.lg,
      borderRadius: radius.lg,
      backgroundColor: colors.primary,
      shadowColor: "#000",
      shadowOpacity: 0.18,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
      elevation: 4,
    },
    fabLabel: { color: colors.onPrimary, fontSize: fontSize.body, fontWeight: "700" },

    pressed: { opacity: 0.6 },
    error: { color: colors.danger, fontSize: fontSize.small },
    notice: { color: colors.success, fontSize: fontSize.small },
  });
}

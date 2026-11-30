import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { AisleIcon } from "@/components/aisle-icon";
import { SearchField } from "@/components/search-field";
import { ErrorScreen, LoadingScreen } from "@/components/status-screens";
import { TextButton } from "@/components/text-button";
import { hapticAdded, hapticReject, hapticTick } from "@/lib/haptics";
import { failureMessage, loadErrorMessage } from "@/lib/network-errors";
import {
  addShoppingItem,
  fetchAisleSettings,
  fetchShoppingEssentials,
  fetchShoppingHistory,
  fetchShoppingList,
  removeShoppingItem,
  setShoppingItemAisle,
  setShoppingItemChecked,
} from "@/lib/shopping";
import {
  AISLE_LABELS,
  buildSuggestions,
  capitalizeLabel,
  findDuplicate,
  guessAisle,
  normalizeLabel,
  parseShoppingEntry,
  SHOPPING_AISLES,
  SHOPPING_LABEL_MAX_LENGTH,
  type ShoppingAisle,
  type ShoppingEssentials,
  type ShoppingHistoryEntry,
  type ShoppingItem,
  type ShoppingSuggestion,
} from "@/lib/shopping-rules";
import { useBottomInset } from "@/lib/use-bottom-inset";
import { useTheme, type Theme } from "@/theme";

type SheetData = {
  // La liste du foyer, tenue à jour ici pendant l'ajout (doublons, articles déjà pris).
  items: ShoppingItem[];
  history: ShoppingHistoryEntry[];
  essentials: ShoppingEssentials;
  chosen: ReadonlyMap<string, ShoppingAisle>;
};

// Ce que la feuille a ajouté, par nom normalisé : retoucher la tuile l'annule.
type AddedMap = Map<string, string>;

// Les habituels montrés d'un coup : quatre rangées de trois.
const USUAL_MAX = 12;

// « Ajouter » (maquette du 30/11 : https://claude.ai/artifact/3d4wbA5CQYBW2c8i9HGtco, comme
// Bring! et Todoist). Ajouter est un moment à part : la liste garde tout l'écran en magasin.
// Un seul champ cherche et crée (« 500 g farine »), les tuiles ajoutent d'un toucher et
// s'annulent d'un autre, les indispensables qui manquent sont en tête.
export default function AddItemsSheet() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const bottomInset = useBottomInset();
  const { width } = useWindowDimensions();
  const [data, setData] = useState<SheetData | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [query, setQuery] = useState("");
  const [added, setAdded] = useState<AddedMap>(new Map());
  // L'action en cours (un nom normalisé) : pas de double ajout sur un double toucher.
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Un article qui vient d'arriver dans « Autres » : on propose de le ranger tout de suite.
  const [unsorted, setUnsorted] = useState<ShoppingItem | null>(null);
  const [isPickingAisle, setIsPickingAisle] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(() => {
    Promise.all([
      fetchShoppingList(groupId),
      fetchShoppingHistory(groupId),
      fetchShoppingEssentials(groupId),
      fetchAisleSettings(groupId),
    ]).then(([items, history, essentials, aisles]) => {
      setData({ items, history, essentials, chosen: aisles.chosen });
      setLoadError(null);
    }, setLoadError);
  }, [groupId]);

  // La liste vient du serveur (un système extérieur) : chargée à l'ouverture de la feuille.
  useEffect(() => {
    load();
  }, [load]);

  if (loadError && !data) {
    return (
      <ErrorScreen
        title="On n’arrive pas à ouvrir l’ajout"
        message={loadErrorMessage(loadError)}
        onRetry={load}
      />
    );
  }
  if (!data) return <LoadingScreen />;

  const memory = { chosen: data.chosen, essentials: data.essentials };
  const entry = parseShoppingEntry(query);
  const entryKey = normalizeLabel(entry.label);
  // Les tuiles touchées ici restent affichées (cochées) : on peut revenir dessus.
  const addedIds = new Set(added.values());
  const suggestions = buildSuggestions(
    data.history,
    data.items.filter((item) => !addedIds.has(item.id)),
    { essentials: data.essentials, chosen: data.chosen, query, max: 40 },
  );
  const missing = suggestions.filter((suggestion) => suggestion.isImportant);
  const usual = suggestions.filter((suggestion) => !suggestion.isImportant).slice(0, USUAL_MAX);
  const exactTile = suggestions.find((suggestion) => normalizeLabel(suggestion.label) === entryKey);

  // La ligne du haut dit ce que fera Entrée : rien, déjà là, remettre, ou un nouvel article.
  const duplicate = entry.label === "" ? null : findDuplicate(data.items, entry.label);
  const action: "none" | "inList" | "restore" | "create" =
    entry.label === ""
      ? "none"
      : duplicate && !addedIds.has(duplicate.id)
        ? duplicate.checkedAt === null
          ? "inList"
          : "restore"
        : duplicate
          ? "none"
          : exactTile && entry.quantity === ""
            ? "none"
            : "create";
  // Le champ laisse la place d'une quantité en tête : le nom seul garde la limite de la base.
  const newLabel = capitalizeLabel(entry.label).slice(0, SHOPPING_LABEL_MAX_LENGTH);
  const guessed = guessAisle(newLabel, data.chosen);

  // Tuiles sur trois colonnes, de la largeur de la feuille.
  const tileWidth = Math.floor((width - theme.spacing.lg * 2 - theme.spacing.sm * 2) / 3);

  function startAction(key: string) {
    setError(null);
    setNotice(null);
    setBusyKey(key);
  }

  async function handleCreate() {
    startAction(entryKey);
    try {
      const item = await addShoppingItem(
        groupId,
        { label: newLabel, quantity: entry.quantity },
        memory,
      );
      hapticAdded();
      setData((current) => current && { ...current, items: [...current.items, item] });
      setAdded((current) => new Map(current).set(normalizeLabel(item.label), item.id));
      setQuery("");
      // Pas reconnu : on propose de le ranger, et le foyer s'en souviendra.
      setUnsorted(item.aisle === "autres" ? item : null);
      setIsPickingAisle(false);
    } catch (cause) {
      hapticReject();
      setError(failureMessage("L’article n’a pas été ajouté", cause));
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRestore(item: ShoppingItem) {
    startAction(normalizeLabel(item.label));
    try {
      await setShoppingItemChecked(item.id, false);
      hapticAdded();
      setData(
        (current) =>
          current && {
            ...current,
            items: current.items.map((other) =>
              other.id === item.id ? { ...other, checkedAt: null, checkedBy: null } : other,
            ),
          },
      );
      setQuery("");
      setNotice(`« ${item.label} » est remis à acheter.`);
    } catch (cause) {
      hapticReject();
      setError(failureMessage("L’article n’a pas été remis", cause));
    } finally {
      setBusyKey(null);
    }
  }

  // Une tuile : un toucher l'ajoute avec sa dernière quantité, un autre l'annule.
  async function handleTile(suggestion: ShoppingSuggestion) {
    const key = normalizeLabel(suggestion.label);
    const addedId = added.get(key);
    startAction(key);
    try {
      if (addedId) {
        await removeShoppingItem(addedId);
        hapticTick();
        setData(
          (current) =>
            current && { ...current, items: current.items.filter((item) => item.id !== addedId) },
        );
        setAdded((current) => {
          const next = new Map(current);
          next.delete(key);
          return next;
        });
        if (unsorted?.id === addedId) setUnsorted(null);
      } else {
        const item = await addShoppingItem(
          groupId,
          { label: suggestion.label, quantity: suggestion.quantity ?? "" },
          memory,
        );
        hapticAdded();
        setData((current) => current && { ...current, items: [...current.items, item] });
        setAdded((current) => new Map(current).set(key, item.id));
        setQuery("");
      }
    } catch (cause) {
      hapticReject();
      setError(
        failureMessage(
          addedId ? "L’article n’a pas été retiré" : "L’article n’a pas été ajouté",
          cause,
        ),
      );
    } finally {
      setBusyKey(null);
    }
  }

  async function handlePickAisle(aisle: ShoppingAisle) {
    if (!unsorted) return;
    const item = unsorted;
    startAction(normalizeLabel(item.label));
    try {
      await setShoppingItemAisle(item, aisle);
      hapticTick();
      setData(
        (current) =>
          current && {
            ...current,
            items: current.items.map((other) =>
              other.id === item.id ? { ...other, aisle } : other,
            ),
            chosen: new Map(current.chosen).set(normalizeLabel(item.label), aisle),
          },
      );
      setUnsorted(null);
      setIsPickingAisle(false);
      setNotice(
        `« ${item.label} » est rangé dans ${AISLE_LABELS[aisle]}. Le foyer s’en souviendra.`,
      );
    } catch (cause) {
      hapticReject();
      setError(failureMessage("Le rayon n’a pas été changé", cause));
    } finally {
      setBusyKey(null);
    }
  }

  // Entrée fait ce qu'annonce la ligne du haut ; sinon, elle touche la tuile du même nom.
  function handleSubmit() {
    if (busyKey !== null) return;
    if (action === "create") handleCreate();
    else if (action === "restore" && duplicate) handleRestore(duplicate);
    else if (action === "inList") hapticReject();
    else if (exactTile && !added.has(entryKey)) handleTile(exactTile);
  }

  function renderTile(suggestion: ShoppingSuggestion) {
    const key = normalizeLabel(suggestion.label);
    const isOn = added.has(key);
    const isBusy = busyKey === key;
    return (
      <Pressable
        key={key}
        onPress={() => handleTile(suggestion)}
        disabled={busyKey !== null}
        accessibilityRole="button"
        accessibilityState={{ selected: isOn, busy: isBusy }}
        accessibilityLabel={`${isOn ? "Retirer" : "Ajouter"} ${suggestion.label}${suggestion.quantity ? `, ${suggestion.quantity}` : ""}${suggestion.isImportant ? ", indispensable" : ""}`}
        style={({ pressed }) => [
          styles.tile,
          { width: tileWidth, minHeight: Math.round(tileWidth * 0.88) },
          isOn && styles.tileOn,
          pressed && styles.pressed,
        ]}
      >
        {suggestion.isImportant ? (
          <MaterialCommunityIcons
            name="star"
            size={14}
            color={isOn ? theme.colors.onPrimary : theme.colors.star}
            style={styles.tileStar}
          />
        ) : null}
        {isBusy ? (
          <ActivityIndicator color={isOn ? theme.colors.onPrimary : theme.colors.primary} />
        ) : (
          <AisleIcon aisle={suggestion.aisle} size={26} />
        )}
        <Text style={[styles.tileLabel, isOn && styles.tileLabelOn]} numberOfLines={2}>
          {suggestion.label}
        </Text>
        <Text style={[styles.tileQuantity, isOn && styles.tileQuantityOn]} numberOfLines={1}>
          {isOn ? "✓ ajouté" : (suggestion.quantity ?? " ")}
        </Text>
      </Pressable>
    );
  }

  const isEmpty = suggestions.length === 0 && action === "none";

  return (
    <View style={styles.sheet}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          Ajouter
        </Text>
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={
            added.size > 0
              ? `Terminé, ${added.size} ${added.size > 1 ? "articles ajoutés" : "article ajouté"}`
              : "Terminé"
          }
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Text style={styles.done}>{added.size > 0 ? `Terminé · ${added.size}` : "Terminé"}</Text>
        </Pressable>
      </View>
      <View style={styles.search}>
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder="Chercher ou écrire un article…"
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
          maxLength={SHOPPING_LABEL_MAX_LENGTH + 12}
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: bottomInset + theme.spacing.lg }]}
        // Clavier ouvert : un toucher sur une tuile ajoute du premier coup.
        keyboardShouldPersistTaps="handled"
      >
        {action === "create" ? (
          <Pressable
            onPress={handleCreate}
            disabled={busyKey !== null}
            accessibilityRole="button"
            accessibilityLabel={`Ajouter ${newLabel}${entry.quantity ? `, ${entry.quantity}` : ""}`}
            style={({ pressed }) => [styles.actionRow, pressed && styles.pressed]}
          >
            <View style={styles.actionIcon}>
              {busyKey === entryKey ? (
                <ActivityIndicator size="small" color={theme.colors.onPrimary} />
              ) : (
                <Feather name="plus" size={20} color={theme.colors.onPrimary} />
              )}
            </View>
            <View style={styles.actionText}>
              <Text style={styles.actionTitle} numberOfLines={1}>
                Ajouter « {newLabel} »{entry.quantity ? ` · ${entry.quantity}` : ""}
              </Text>
              {guessed !== "autres" ? (
                <Text style={styles.actionHint}>Rayon : {AISLE_LABELS[guessed]}</Text>
              ) : null}
            </View>
          </Pressable>
        ) : action === "restore" && duplicate ? (
          <Pressable
            onPress={() => handleRestore(duplicate)}
            disabled={busyKey !== null}
            accessibilityRole="button"
            accessibilityLabel={`Remettre ${duplicate.label} à acheter`}
            style={({ pressed }) => [styles.actionRow, pressed && styles.pressed]}
          >
            <View style={styles.actionIcon}>
              <Feather name="rotate-ccw" size={18} color={theme.colors.onPrimary} />
            </View>
            <View style={styles.actionText}>
              <Text style={styles.actionTitle} numberOfLines={1}>
                Remettre « {duplicate.label} » à acheter
              </Text>
              <Text style={styles.actionHint}>Il est déjà coché dans la liste</Text>
            </View>
          </Pressable>
        ) : action === "inList" && duplicate ? (
          <View style={styles.actionRow} accessibilityLiveRegion="polite">
            <View style={[styles.actionIcon, styles.actionIconMuted]}>
              <Feather name="check" size={18} color={theme.colors.textMuted} />
            </View>
            <Text style={[styles.actionTitle, styles.actionText]} numberOfLines={2}>
              « {duplicate.label} » est déjà dans la liste
            </Text>
          </View>
        ) : null}

        {unsorted ? (
          <View style={styles.unsorted} accessibilityLiveRegion="polite">
            <View style={styles.unsortedLine}>
              <Text style={styles.unsortedText}>« {unsorted.label} » est rangé dans Autres.</Text>
              {!isPickingAisle ? (
                <TextButton label="Choisir le rayon" onPress={() => setIsPickingAisle(true)} />
              ) : null}
            </View>
            {isPickingAisle ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.aisleChips}
              >
                {SHOPPING_AISLES.filter((aisle) => aisle !== "autres").map((aisle) => (
                  <Pressable
                    key={aisle}
                    onPress={() => handlePickAisle(aisle)}
                    disabled={busyKey !== null}
                    accessibilityRole="button"
                    accessibilityLabel={`Ranger dans ${AISLE_LABELS[aisle]}`}
                    style={({ pressed }) => [styles.aisleChip, pressed && styles.pressed]}
                  >
                    <AisleIcon aisle={aisle} size={16} />
                    <Text style={styles.aisleChipText}>{AISLE_LABELS[aisle]}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}
          </View>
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

        {missing.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Il manque
            </Text>
            <View style={styles.tiles}>{missing.map(renderTile)}</View>
          </View>
        ) : null}
        {usual.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              {query.trim() === "" ? "Souvent acheté" : "Déjà acheté"}
            </Text>
            <View style={styles.tiles}>{usual.map(renderTile)}</View>
          </View>
        ) : null}

        {isEmpty ? (
          <Text style={styles.empty}>
            {query.trim() === ""
              ? "Écris ce qui manque, avec la quantité devant si tu veux (« 500 g farine »). Ce que le foyer achète souvent apparaîtra ici."
              : "Rien de ce nom dans vos habitudes."}
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

function createStyles({ colors, spacing, radius, fonts, fontSize }: Theme) {
  return StyleSheet.create({
    sheet: { flex: 1 },
    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.xl,
      paddingBottom: spacing.md,
    },
    title: {
      flex: 1,
      color: colors.text,
      fontFamily: fonts.displayBold,
      fontSize: fontSize.heading,
    },
    done: { color: colors.primary, fontSize: fontSize.body, fontWeight: "700" },
    search: { paddingHorizontal: spacing.lg },
    scroll: { flex: 1 },
    content: { padding: spacing.lg, gap: spacing.lg },

    // La ligne du haut : ce que fera Entrée.
    actionRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      padding: spacing.md,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
    },
    actionIcon: {
      width: 32,
      height: 32,
      borderRadius: radius.pill,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primary,
    },
    actionIconMuted: { backgroundColor: colors.surface2 },
    actionText: { flex: 1, minWidth: 0 },
    actionTitle: { color: colors.text, fontSize: fontSize.body, fontWeight: "600" },
    actionHint: { color: colors.textMuted, fontSize: fontSize.small },

    unsorted: {
      gap: spacing.sm,
      padding: spacing.md,
      borderRadius: radius.lg,
      backgroundColor: colors.surface2,
    },
    unsortedLine: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
    unsortedText: { flex: 1, color: colors.text, fontSize: fontSize.small },
    aisleChips: { gap: spacing.xs + 2 },
    aisleChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      height: 36,
      paddingHorizontal: spacing.md,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
    },
    aisleChipText: { color: colors.text, fontSize: fontSize.small, fontWeight: "600" },
    notice: { color: colors.textMuted, fontSize: fontSize.small },
    error: { color: colors.danger, fontSize: fontSize.small },

    section: { gap: spacing.sm },
    sectionTitle: {
      color: colors.textMuted,
      fontSize: fontSize.small,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 0.6,
    },
    tiles: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
    // Une tuile : l'emoji du rayon, le nom, la quantité. Cochée, elle passe en couleur.
    tile: {
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
      padding: spacing.sm,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
    },
    tileOn: { backgroundColor: colors.primary },
    tileStar: { position: "absolute", top: 6, right: 8 },
    tileLabel: {
      color: colors.text,
      fontSize: fontSize.small,
      fontWeight: "600",
      textAlign: "center",
    },
    tileLabelOn: { color: colors.onPrimary },
    tileQuantity: { color: colors.textMuted, fontSize: 12 },
    tileQuantityOn: { color: colors.onPrimary, fontWeight: "700" },
    empty: { color: colors.textMuted, fontSize: fontSize.body, lineHeight: 24 },
    pressed: { opacity: 0.7 },
  });
}

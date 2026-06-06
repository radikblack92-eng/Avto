import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ExternalLink, Search, ShoppingBag, Star } from "lucide-react-native";
import { searchMarketplaceOffers } from "../services/diagnosticAssistant";
import { useGarageStore } from "../store";
import { colors, radii } from "../styles/theme";
import type { MarketplaceOffer, MarketplaceProvider } from "../types";
import type { RootTabParamList } from "../navigation";

type MarketRoute = RouteProp<RootTabParamList, "Market">;

const PROVIDER_META: Record<
  MarketplaceProvider,
  { title: string; color: string; darkText?: boolean }
> = {
  ozon: { title: "Ozon", color: "#2563eb" },
  yandex: { title: "Яндекс Маркет", color: "#facc15", darkText: true },
  wildberries: { title: "Wildberries", color: "#a855f7" },
  aliexpress: { title: "AliExpress", color: "#f97316" },
  avito: { title: "Avito", color: "#22c55e", darkText: true },
};

function getProviderTitle(provider: MarketplaceProvider) {
  return PROVIDER_META[provider].title;
}

function getProviderColor(provider: MarketplaceProvider) {
  return PROVIDER_META[provider].color;
}

function usesDarkProviderText(provider: MarketplaceProvider) {
  return Boolean(PROVIDER_META[provider].darkText);
}

export function MarketScreen() {
  const insets = useSafeAreaInsets();
  const route = useRoute<MarketRoute>();
  const activeVehicle = useGarageStore((state) => state.getActiveVehicle());
  const initialQuery = route.params?.initialQuery ?? "";

  const [query, setQuery] = useState(initialQuery);
  const [offers, setOffers] = useState<MarketplaceOffer[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const submitSearch = async (nextQuery = query) => {
    const trimmedQuery = nextQuery.trim();
    if (!trimmedQuery) {
      setOffers([]);
      return;
    }

    setIsLoading(true);
    try {
      const nextOffers = await searchMarketplaceOffers({
        query: trimmedQuery,
        vehicle: activeVehicle,
      });
      setOffers(nextOffers);
    } catch {
      Alert.alert("Маркет недоступен", "Не удалось получить предложения. Попробуйте позже.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!initialQuery) {
      return;
    }

    const timeoutId = setTimeout(() => {
      setQuery(initialQuery);
      void submitSearch(initialQuery);
    }, 0);

    return () => clearTimeout(timeoutId);
    // initialQuery is the only external trigger: submitSearch reads current vehicle safely.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const openOffer = async (offer: MarketplaceOffer) => {
    const canOpen = await Linking.canOpenURL(offer.affiliate_url);
    if (!canOpen) {
      Alert.alert("Не удалось открыть ссылку", "Проверьте подключение к интернету.");
      return;
    }

    await Linking.openURL(offer.affiliate_url);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>Партнерский подбор</Text>
      <Text style={styles.title}>Маркет</Text>
      <Text style={styles.subtitle}>
        Подбор деталей по автомобилю и симптому. Заказ и оплата всегда проходят на стороне
        маркетплейса.
      </Text>

      <View style={styles.searchCard}>
        {route.params?.partLabel ? (
          <View style={styles.sourceBadge}>
            <ShoppingBag size={16} color={colors.orange} />
            <Text style={styles.sourceText}>Из диагностики: {route.params.partLabel}</Text>
          </View>
        ) : null}
        <View style={styles.searchRow}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Например: стойка стабилизатора Opel Astra H"
            placeholderTextColor={colors.textSubtle}
            style={styles.searchInput}
            returnKeyType="search"
            onSubmitEditing={() => void submitSearch()}
          />
          <Pressable
            disabled={isLoading}
            onPress={() => void submitSearch()}
            style={({ pressed }) => [
              styles.searchButton,
              isLoading && styles.disabledButton,
              pressed && !isLoading && styles.pressed,
            ]}
          >
            <Search size={20} color={colors.white} />
          </Pressable>
        </View>
      </View>

      {activeVehicle ? (
        <View style={styles.vehicleHint}>
          <Text style={styles.vehicleHintText}>
            Поиск учитывает: {activeVehicle.make} {activeVehicle.model}, {activeVehicle.year}
          </Text>
        </View>
      ) : null}

      <View style={styles.resultsHeader}>
        <Text style={styles.sectionTitle}>Предложения</Text>
        <Text style={styles.resultsCount}>
          {isLoading ? "загрузка" : `${offers.length} шт.`}
        </Text>
      </View>

      {offers.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Начните поиск</Text>
          <Text style={styles.emptyText}>
            Нажмите на тег детали в диагностике или введите название детали вручную.
          </Text>
        </View>
      ) : (
        offers.map((offer) => (
          <OfferCard key={offer.id} offer={offer} onOpen={() => void openOffer(offer)} />
        ))
      )}
    </ScrollView>
  );
}

interface OfferCardProps {
  offer: MarketplaceOffer;
  onOpen: () => void;
}

function OfferCard({ offer, onOpen }: OfferCardProps) {
  return (
    <View style={styles.offerCard}>
      <Image source={{ uri: offer.image_url }} style={styles.offerImage} />
      <View style={styles.offerBody}>
        <View style={styles.offerTopRow}>
          <View style={styles.badgesRow}>
            <View
              style={[
                styles.providerBadge,
                { backgroundColor: getProviderColor(offer.provider) },
              ]}
            >
              <Text
                style={[
                  styles.providerText,
                  usesDarkProviderText(offer.provider) && styles.providerTextDark,
                ]}
              >
                {getProviderTitle(offer.provider)}
              </Text>
            </View>
            {offer.is_demo ? (
              <View style={styles.demoBadge}>
                <Text style={styles.demoBadgeText}>demo</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.ratingRow}>
            <Star size={14} color="#facc15" fill="#facc15" />
            <Text style={styles.ratingText}>{offer.rating.toFixed(1)}</Text>
          </View>
        </View>
        <Text style={styles.offerTitle}>{offer.title}</Text>
        <Text style={styles.deliveryText}>{offer.delivery_label}</Text>
        {offer.compatibility_note ? (
          <Text style={styles.compatibilityText}>{offer.compatibility_note}</Text>
        ) : null}
        <View style={styles.offerFooter}>
          <Text style={styles.priceText}>
            {offer.price > 0 ? `${offer.price.toLocaleString("ru-RU")} ₽` : "Поиск"}
          </Text>
          <Pressable onPress={onOpen} style={({ pressed }) => [styles.openButton, pressed && styles.pressed]}>
            <Text style={styles.openButtonText}>Открыть</Text>
            <ExternalLink size={15} color={colors.white} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.background,
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 34,
  },
  eyebrow: {
    color: colors.orange,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "900",
    letterSpacing: -0.8,
    marginTop: 2,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 18,
    marginTop: 6,
  },
  searchCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    gap: 12,
    padding: 14,
  },
  sourceBadge: {
    alignItems: "center",
    backgroundColor: colors.orangeSoft,
    borderRadius: radii.pill,
    flexDirection: "row",
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  sourceText: {
    color: "#fed7aa",
    flex: 1,
    fontSize: 12,
    fontWeight: "800",
  },
  searchRow: {
    flexDirection: "row",
    gap: 10,
  },
  searchInput: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderRadius: radii.control,
    borderWidth: 1,
    color: colors.text,
    flex: 1,
    fontSize: 14,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  searchButton: {
    alignItems: "center",
    backgroundColor: colors.orange,
    borderRadius: radii.control,
    justifyContent: "center",
    width: 48,
  },
  disabledButton: {
    opacity: 0.62,
  },
  vehicleHint: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 12,
    padding: 12,
  },
  vehicleHintText: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  resultsHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
    marginTop: 20,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900",
  },
  resultsCount: {
    color: colors.textSubtle,
    fontSize: 13,
    fontWeight: "800",
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    padding: 18,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  offerCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
    overflow: "hidden",
    padding: 12,
  },
  offerImage: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: 18,
    height: 96,
    width: 96,
  },
  offerBody: {
    flex: 1,
    gap: 7,
  },
  offerTopRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  badgesRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
  },
  providerBadge: {
    borderRadius: radii.pill,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  providerText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: "900",
  },
  providerTextDark: {
    color: "#111827",
  },
  demoBadge: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  demoBadgeText: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  ratingRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4,
  },
  ratingText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800",
  },
  offerTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "900",
    lineHeight: 19,
  },
  deliveryText: {
    color: colors.textMuted,
    fontSize: 12,
  },
  compatibilityText: {
    color: colors.textSubtle,
    fontSize: 11,
    lineHeight: 16,
  },
  offerFooter: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 2,
  },
  priceText: {
    color: colors.green,
    fontSize: 16,
    fontWeight: "900",
  },
  openButton: {
    alignItems: "center",
    backgroundColor: colors.orange,
    borderRadius: 14,
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  openButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "900",
  },
  pressed: {
    opacity: 0.72,
  },
});

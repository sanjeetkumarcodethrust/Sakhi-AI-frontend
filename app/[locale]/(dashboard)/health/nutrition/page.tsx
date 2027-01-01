"use client";
import { localDate } from "@/lib/local-date";

import { useState, useCallback, useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useAuthStore } from "@/lib/auth-store";
import {
  nutritionApi,
  type FoodSearchResultResponse,
  type FoodDetailResponse,
  type DailyNutritionResponse,
  type NutritionLogItemCreate,
  type NutritionLogItemResponse,
} from "@/lib/api";
import { FoodSearch } from "@/components/health/nutrition/FoodSearch";
import { FoodDetailModal } from "@/components/health/nutrition/FoodDetailModal";
import { MealSection } from "@/components/health/nutrition/MealSection";
import { DailyNutritionSummary } from "@/components/health/nutrition/DailyNutritionSummary";
import { FoodVisionUpload } from "@/components/health/nutrition/FoodVisionUpload";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import {
  HealthProfileRequiredCard,
  isHealthProfileRequiredError,
} from "@/components/health/HealthProfileRequiredCard";

type Meal = NutritionLogItemCreate["meal_type"];

type ModalState =
  | { type: "none" }
  | { type: "detail"; food: FoodDetailResponse; defaultMeal?: Meal }
  | { type: "edit"; item: NutritionLogItemResponse; food: FoodDetailResponse; meal: Meal };

export default function NutritionPage() {
  const t = useTranslations("Nutrition");
  const locale = useLocale();
  const nutritionHistoryHref =
    locale === "en" ? "/health/nutrition/history" : `/${locale}/health/nutrition/history`;
  const token = useAuthStore(s => s.token);

  const today = localDate();
  const [summary, setSummary] = useState<DailyNutritionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [modal, setModal] = useState<ModalState>({ type: "none" });
  const [operationError, setOperationError] = useState("");
  const [defaultMeal, setDefaultMeal] = useState<Meal>();
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const fetchSummary = useCallback(async () => {
    if (!token) return;
    try {
      setError(null);
      const data = await nutritionApi.getTodaySummary(token, today);
      setSummary(data);
    } catch (e: unknown) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [token, today]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const handleSearch = useCallback(
    async (query: string): Promise<FoodSearchResultResponse[]> => {
      if (!token) return [];
      const res = await nutritionApi.searchFoods(token, { q: query, page_size: 15 });
      return res.results;
    },
    [token]
  );

  const handleSelectFood = async (food: FoodSearchResultResponse, defaultMeal?: Meal) => {
    if (!token) return;
    setOperationError("");
    try {
      const detail = await nutritionApi.getFoodDetail(token, food.id);
      setModal({ type: "detail", food: detail, defaultMeal });
    } catch (err) {
      setOperationError(err instanceof Error ? err.message : "Unable to open food details.");
    }
  };

  const handleLogFood = async (data: NutritionLogItemCreate) => {
    if (!token) return;
    await nutritionApi.logFood(token, data);
    showToast(t("toast.foodLogged"));
    await fetchSummary();
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!token) return;
    setOperationError("");
    try {
      await nutritionApi.deleteLogItem(token, itemId);
      showToast(t("toast.foodDeleted"));
      await fetchSummary();
    } catch (err) {
      setOperationError(err instanceof Error ? err.message : "Unable to delete this entry.");
    }
  };

  async function editFood(item: NutritionLogItemResponse, meal: Meal) {
    if (!token) return;
    setOperationError("");
    try {
      const food = await nutritionApi.getFoodDetail(token, item.food_id);
      setModal({ type: "edit", item, food, meal });
    } catch (err) {
      setOperationError(err instanceof Error ? err.message : "Unable to open this entry.");
    }
  }

  function addFoodForMeal(meal: Meal) {
    setDefaultMeal(meal);
    document.getElementById("food-search-input")?.focus();
  }

  if (!token) {
    return (
      <div className="flex flex-1 items-center justify-center rounded-2xl border border-[#E8DED3] bg-[#FFFDF9] p-8 text-center shadow-sm">
        <p className="text-[#36212B]/75">{t("errors.notAuthenticated")}</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-1 flex-col gap-6 py-2 animate-pulse">
        <div className="h-32 bg-peach/10 rounded-3xl" />
        <div className="h-40 bg-peach/5 rounded-2xl" />
        <div className="h-40 bg-peach/5 rounded-2xl" />
      </div>
    );
  }

  if (isHealthProfileRequiredError(error)) {
    return <HealthProfileRequiredCard section="your nutrition and meals" />;
  }

  if (error) {
    const message = error instanceof Error ? error.message : "Failed to load nutrition data";
    return (
      <Card padding="lg" className="flex flex-col items-center justify-center gap-4 text-center py-12">
        <span className="text-4xl" aria-hidden="true">⚠️</span>
        <p role="alert" className="text-sm text-ink/75">{message}</p>
        <Button type="button" variant="secondary" size="sm" onClick={fetchSummary}>
          {t("actions.retry")}
        </Button>
      </Card>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-6 pb-8">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed top-4 right-4 z-50 bg-green-600 text-white px-4 py-2 rounded-2xl text-sm shadow-lg animate-bounce">
          ✓ {toastMsg}
        </div>
      )}

      {/* Page header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#36212B] md:text-3xl">{t("hub.title")}</h1>
          <p className="text-sm text-ink/50 mt-0.5">
            {new Date(today + "T00:00:00").toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        <Link
          href={nutritionHistoryHref}
          className="text-sm font-semibold text-[#76283E] hover:underline"
        >
          {t("hub.history")}
        </Link>
      </div>

      {/* Daily summary */}
      {summary && !summary.is_empty ? (
        <DailyNutritionSummary total={summary.total} foodsCount={summary.foods_logged_count} />
      ) : (
        <div className="rounded-2xl bg-peach/5 border border-peach/20 p-6 text-center">
          <span className="text-4xl mb-3 block">🥗</span>
          <p className="text-sm font-medium text-ink">{t("hub.emptyTitle")}</p>
          <p className="text-xs text-ink/50 mt-1">{t("hub.emptySubtitle")}</p>
        </div>
      )}

      {operationError && <p role="alert">{operationError}</p>}
      {/* Food search */}
      <div className="rounded-2xl border border-peach/20 bg-white p-5">
        <h2 className="text-sm font-semibold text-ink mb-3">{t("search.title")}</h2>
        <FoodSearch
          onSearch={handleSearch}
          onSelect={(food) => handleSelectFood(food, defaultMeal)}
        />
      </div>

      {/* AI Vision upload */}
      <div className="mt-2">
        <FoodVisionUpload />
      </div>

      {/* Meal sections */}
      {summary && summary.meals.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-ink">{t("hub.todaysMeals")}</h2>
          {summary.meals.map((meal) => (
            <MealSection
              key={meal.meal_type}
              meal={meal}
              onEditItem={(item) => void editFood(item, meal.meal_type as Meal)}
              onDeleteItem={handleDeleteItem}
              onAddFood={() => addFoodForMeal(meal.meal_type as Meal)}
            />
          ))}
        </div>
      )}

      {/* Food detail modal */}
      {modal.type === "detail" && (
        <FoodDetailModal
          food={modal.food}
          onLog={handleLogFood}
          onClose={() => setModal({ type: "none" })}
          defaultDate={today}
          defaultMeal={modal.defaultMeal}
        />
      )}
      {modal.type === "edit" && (
        <FoodDetailModal
          food={modal.food}
          initialQuantity={modal.item.quantity_servings}
          initialServingId={modal.item.serving_option_id}
          defaultMeal={modal.meal}
          defaultDate={today}
          onClose={() => setModal({ type: "none" })}
          onLog={async ({ serving_option_id, quantity_servings, meal_type, log_date }) => {
            await nutritionApi.updateLogItem(token, modal.item.id, { serving_option_id, quantity_servings, meal_type, log_date });
            await fetchSummary();
          }}
        />
      )}
    </div>
  );
}

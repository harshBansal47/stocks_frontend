// BucketManagement.tsx
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "../components/ui/form";
import { useAuth } from "../components/features/AuthContext";
import { useToast } from "../hooks/useToast";
import { apiRequest } from "../components/lib/queryClient";
import { Trash2, Plus, X, Layers } from "lucide-react";
import { Badge } from "../components/ui/badge";
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { ApiResponse } from "../components/lib/utils";
import { CustomModelAddStocks } from "../components/CustomAddStocksModal";

const bucketSchema = z.object({
  name: z.string().min(1, "Bucket name is required"),
});

type BucketFormData = z.infer<typeof bucketSchema>;

export interface Bucket {
  _id: string;
  name: string;
  pairs?: string[];
  stocks?: { underlying_symbol?: string }[];
  category: "stocks" | "crypto";
  userId: string;
  type: "user" | "common";
  updatedAt?: string;
}

const primaryButton =
  "h-10 rounded-lg bg-indigo-600 px-5 font-medium text-white shadow-sm hover:bg-indigo-700";
const inputStyle =
  "h-10 rounded-lg border-slate-200 bg-white focus-visible:ring-indigo-500";

export default function BucketManagement() {
  const { user, currentTradingMode } = useAuth();
  const { toast } = useToast();
  const [expandedBuckets, setExpandedBuckets] = useState<Record<string, boolean>>({});
  const queryClient = useQueryClient();
  const [activeBucket, setActiveBucket] = useState<Bucket | null>(null);
  const [pairSearch, setPairSearch] = useState("");
  const [pairModalOpen, setPairModalOpen] = useState(false);
  const [selectedPairs, setSelectedPairs] = useState<any[]>([]);

  const { data: buckets = [], isLoading } = useQuery<Bucket[]>({
    queryKey: ["api/buckets", user?.userId, user?.role, currentTradingMode],
    queryFn: async () => {
      if (!user?.userId || !user?.role || !currentTradingMode) return [];
      const api_url = `api/buckets?userId=${user.userId}&role=${user.role}&category=${currentTradingMode}`;
      const res = await apiRequest<ApiResponse<Bucket[]>>("GET", api_url);
      return res.data;
    },
    enabled: !!user?.userId && !!user?.role && !!currentTradingMode,
  });

  const form = useForm<BucketFormData>({
    resolver: zodResolver(bucketSchema),
    defaultValues: { name: "" },
  });

  const createMutation = useMutation({
    mutationFn: (data: Omit<Bucket, "_id" | "pairs" | "updatedAt">) => {
      const queryParams = new URLSearchParams({
        userId: user?.userId || "",
        userRole: user?.role || "",
      }).toString();

      return apiRequest("POST", `api/bucket?${queryParams}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["api/buckets", user?.userId, user?.role, currentTradingMode],
      });
      form.reset();
      toast({ title: "Success", description: "Bucket created" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create Bucket", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest("DELETE", `api/buckets/${id}`, undefined, {
        userId: user?.userId,
        role: user?.role,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["api/buckets"] }),
    onError: () => {
      toast({ title: "Error", description: "Failed to delete bucket", variant: "destructive" });
    },
  });

  const addPairsMutation = useMutation({
    mutationFn: async ({ id, pairs }: { id: string; pairs: any[] }) =>
      apiRequest("POST", `api/buckets/${id}/pairs`, {
        pairs,
        userId: user?.userId,
        userRole: user?.role,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api/buckets"] });
      toast({ title: "Updated", description: "Pairs added" });
      setPairModalOpen(false);
      setSelectedPairs([]);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add pairs", variant: "destructive" });
    },
  });

  const removePairsMutation = useMutation({
    mutationFn: async ({ id, pairs }: { id: string; pairs: any[] }) =>
      apiRequest("DELETE", `api/buckets/${id}/pair`, {
        pairs,
        userId: user?.userId,
        userRole: user?.role,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api/buckets"] });
      toast({ title: "Updated", description: "Pairs removed" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to remove pairs", variant: "destructive" });
    },
  });

  const onSubmit = (data: BucketFormData) => {
    if (!user) return;
    createMutation.mutate({
      name: data.name,
      category: currentTradingMode,
      userId: user.userId,
      type: user.role === "admin" ? "common" : "user",
    });
  };

  const handleAddPairsClick = (bucket: Bucket) => {
    setActiveBucket(bucket);
    setPairModalOpen(true);
  };

  const handleAddPair = (pair: string) => {
    if (!pair) return;
    if (!selectedPairs.includes(pair)) {
      setSelectedPairs((prev) => [...prev, pair]);
    }
    setPairSearch("");
  };

  const handleRemovePair = (pair: any) => {
    setSelectedPairs((prev) => prev.filter((p) => p !== pair));
  };

  const handleRemoveItemFromBucket = (bucket: Bucket, item: any) => {
    const itemValue = currentTradingMode === "stocks" ? item.underlying_symbol : item;
    if (!bucket._id || !itemValue) return;
    removePairsMutation.mutate({ id: bucket._id, pairs: [itemValue] });
  };

  const handleSavePairs = (pairs: any[]) => {
    if (activeBucket) {
      addPairsMutation.mutate({ id: activeBucket._id, pairs });
    }
  };

  const itemLabel = currentTradingMode === "crypto" ? "pairs" : "stocks";

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-1 py-2 text-slate-900">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight">Buckets</h2>
        <p className="mt-1 text-sm text-slate-500">
          Group your {itemLabel} into watchlists you can manage in one place.
        </p>
      </header>

      <Card className="rounded-xl border-slate-200 bg-white shadow-sm">
        <CardContent className="p-5">
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="flex flex-col gap-3 sm:flex-row sm:items-start"
            >
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormLabel className="text-sm font-medium text-slate-700">
                      New bucket name
                    </FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g. Top Stocks" className={inputStyle} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className={`${primaryButton} sm:mt-8`}>
                <Plus className="mr-1.5 h-4 w-4" />
                Create bucket
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((n) => (
            <div key={n} className="h-72 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : buckets.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 px-6 py-14 text-center">
          <Layers className="mx-auto h-8 w-8 text-indigo-500" />
          <p className="mt-3 font-medium">No buckets yet</p>
          <p className="mt-1 text-sm text-slate-500">Name your first bucket above to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[...buckets]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((bucket) => {
              const isExpanded = expandedBuckets[bucket._id] || false;
              const toggleExpand = () => {
                setExpandedBuckets((prev) => ({ ...prev, [bucket._id]: !prev[bucket._id] }));
              };

              const displayItems =
                currentTradingMode === "crypto" ? bucket.pairs || [] : bucket.stocks || [];
              const visibleItems: any[] = isExpanded ? displayItems : displayItems.slice(0, 3);

              return (
                <Card
                  key={bucket._id}
                  className="flex h-72 flex-col rounded-xl border-slate-200 bg-white shadow-sm transition hover:border-indigo-300 hover:shadow-md"
                >
                  <CardContent className="flex h-full min-h-0 flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="truncate text-base font-semibold">{bucket.name}</h4>
                        <div className="mt-1.5 flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className={
                              bucket.type === "common"
                                ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                                : "border-slate-200 bg-slate-50 text-slate-600"
                            }
                          >
                            {bucket.type === "common" ? "Admin" : "User"}
                          </Badge>
                          <span className="text-xs text-slate-500">
                            {displayItems.length} {itemLabel}
                          </span>
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Add ${itemLabel} to ${bucket.name}`}
                          className="h-8 w-8 p-0 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                          onClick={() => handleAddPairsClick(bucket)}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete ${bucket.name}`}
                          className="h-8 w-8 p-0 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          onClick={() => deleteMutation.mutate(bucket._id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="mt-4 min-h-0 flex-1 overflow-y-auto border-t border-slate-100 pt-2 text-sm">
                      {visibleItems.length > 0 ? (
                        visibleItems.map((item, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between rounded-md px-2 py-1.5 hover:bg-slate-50"
                          >
                            <span className="font-medium text-slate-700">
                              {currentTradingMode === "crypto" ? item : item.underlying_symbol}
                            </span>
                            <button
                              className="text-xs text-slate-400 hover:text-red-600"
                              onClick={() => handleRemoveItemFromBucket(bucket, item)}
                            >
                              Remove
                            </button>
                          </div>
                        ))
                      ) : (
                        <p className="py-8 text-center text-slate-400">No {itemLabel} yet</p>
                      )}
                    </div>

                    {displayItems.length > 3 && (
                      <button
                        className="mt-3 self-start text-xs font-medium text-indigo-600 hover:text-indigo-800"
                        onClick={toggleExpand}
                      >
                        {isExpanded ? "Show less" : `Show all ${displayItems.length}`}
                      </button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
        </div>
      )}

      {currentTradingMode === "crypto" ? (
        <Dialog open={pairModalOpen} onOpenChange={setPairModalOpen}>
          <DialogContent className="max-w-md rounded-xl bg-white">
            <DialogHeader>
              <DialogTitle>Add pairs to {activeBucket?.name}</DialogTitle>
            </DialogHeader>
            <div className="flex gap-2">
              <Input
                value={pairSearch}
                onChange={(e) => setPairSearch(e.target.value)}
                placeholder="Enter pair (e.g., BTCUSDT)"
                className={inputStyle}
              />
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-lg"
                onClick={() => handleAddPair(pairSearch)}
                disabled={!pairSearch.trim()}
              >
                Add
              </Button>
            </div>
            {selectedPairs.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {selectedPairs.map((pair) => (
                  <Badge key={pair} variant="secondary" className="bg-indigo-50 py-1 text-indigo-700">
                    {pair}
                    <button
                      aria-label={`Remove ${pair}`}
                      onClick={() => handleRemovePair(pair)}
                      className="ml-1.5 hover:text-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
            <div className="flex justify-end">
              <Button
                className={primaryButton}
                onClick={() => handleSavePairs(selectedPairs)}
                disabled={selectedPairs.length === 0}
              >
                Save pairs
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      ) : (
        <CustomModelAddStocks
          onAddStocks={handleSavePairs}
          onClose={() => setPairModalOpen(false)}
          show={pairModalOpen}
        />
      )}
    </div>
  );
}
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  BadgeCheck,
  Copy,
  Loader2,
  Settings2,
  Trash2,
  Users,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { Switch } from "../components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../components/ui/form";
import { apiRequest } from "../components/lib/queryClient";
import { ApiResponse } from "../components/lib/utils";
import { useToast } from "../hooks/useToast";

export interface CopyTradingStrategy {
  _id: string;
  name: string;
  description?: string | null;
  category: string;
  refreshInterval: number;
  autoCutoffEnabled: boolean;
  trailingEnabled: boolean;
  isActive: boolean;
  maxFollowers?: number | null;
  minCapital?: number | null;
  filterConfigs: unknown[];
  subscriber_count: number;
  already_subscribed: boolean;
  can_subscribe: boolean;
}

export interface CopyTradingSubscription {
  _id: string;
  userId: string;
  masterStrategyId: string;
  isEnabled: boolean;
  capitalAllocation: number;
  maxPositionSize?: number | null;
  stopLossOverride?: number | null;
  trailingStopOverride?: number | null;
  isActive: boolean;
  totalTrades: number;
  totalPnl: number;
  startedAt?: string;
  lastTradeAt?: string | null;
  master_strategy_name?: string;
  master_strategy_active?: boolean;
}

const subscribeSchema = z.object({
  capitalAllocation: z.coerce
    .number({ invalid_type_error: "Required" })
    .min(1, "Minimum 1%")
    .max(100, "Maximum 100%"),
  maxPositionSize: z.string().optional(),
  stopLossOverride: z.string().optional(),
  trailingStopOverride: z.string().optional(),
});

type SubscribeFormValues = z.infer<typeof subscribeSchema>;

const subscriptionUpdateSchema = z.object({
  isEnabled: z.boolean(),
  capitalAllocation: z.coerce
    .number({ invalid_type_error: "Required" })
    .min(1, "Minimum 1%")
    .max(100, "Maximum 100%"),
  maxPositionSize: z.string().optional(),
  stopLossOverride: z.string().optional(),
  trailingStopOverride: z.string().optional(),
});

type SubscriptionUpdateValues = z.infer<typeof subscriptionUpdateSchema>;

const emptySubscribe: SubscribeFormValues = {
  capitalAllocation: 100,
  maxPositionSize: "",
  stopLossOverride: "",
  trailingStopOverride: "",
};

const percentToForm = (value?: number | null) => (value == null ? "" : String(value));

const formToPayload = (values: {
  capitalAllocation: number;
  maxPositionSize?: string;
  stopLossOverride?: string;
  trailingStopOverride?: string;
}) => ({
  capitalAllocation: values.capitalAllocation,
  maxPositionSize: values.maxPositionSize?.trim() ? Number(values.maxPositionSize) : undefined,
  stopLossOverride: values.stopLossOverride?.trim() ? Number(values.stopLossOverride) : undefined,
  trailingStopOverride: values.trailingStopOverride?.trim()
    ? Number(values.trailingStopOverride)
    : undefined,
});

const overrideFields: {
  name: "maxPositionSize" | "stopLossOverride" | "trailingStopOverride";
  label: string;
  hint: string;
  max?: number;
}[] = [
  { name: "maxPositionSize", label: "Max position size", hint: "Optional, > 0" },
  { name: "stopLossOverride", label: "Stop loss override (%)", hint: "0 – 100", max: 100 },
  { name: "trailingStopOverride", label: "Trailing stop override (%)", hint: "0 – 100", max: 100 },
];

function OverrideFields({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  control,
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  control: any;
}) {
  return (
    <>
      <FormField
        control={control}
        name="capitalAllocation"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Capital allocation (%)</FormLabel>
            <FormControl>
              <Input type="number" min={1} max={100} {...field} />
            </FormControl>
            <p className="text-xs text-muted-foreground">Share of your capital, 1 – 100</p>
            <FormMessage />
          </FormItem>
        )}
      />
      {overrideFields.map((item) => (
        <FormField
          key={item.name}
          control={control}
          name={item.name}
          render={({ field }) => (
            <FormItem>
              <FormLabel>{item.label}</FormLabel>
              <FormControl>
                <Input type="number" step="any" min={0} max={item.max} placeholder="Not set" {...field} />
              </FormControl>
              <p className="text-xs text-muted-foreground">{item.hint}</p>
              <FormMessage />
            </FormItem>
          )}
        />
      ))}
    </>
  );
}

export default function CopyTrading() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [subscribeTarget, setSubscribeTarget] = useState<CopyTradingStrategy | null>(null);
  const [editTarget, setEditTarget] = useState<CopyTradingSubscription | null>(null);

  const subscribeForm = useForm<SubscribeFormValues>({
    resolver: zodResolver(subscribeSchema),
    defaultValues: emptySubscribe,
  });

  const editForm = useForm<SubscriptionUpdateValues>({
    resolver: zodResolver(subscriptionUpdateSchema),
    defaultValues: {
      isEnabled: true,
      capitalAllocation: 100,
      maxPositionSize: "",
      stopLossOverride: "",
      trailingStopOverride: "",
    },
  });

  const { data: available, isLoading: availableLoading } = useQuery<CopyTradingStrategy[]>({
    queryKey: ["api/copy-trading/available-strategies"],
    queryFn: async () => {
      const res = await apiRequest<ApiResponse<CopyTradingStrategy[]>>(
        "GET",
        "api/copy-trading/available-strategies",
        undefined,
        undefined,
        "crypto"
      );
      return res.data ?? [];
    },
  });

  const { data: subscriptions, isLoading: subscriptionsLoading } = useQuery<
    CopyTradingSubscription[]
  >({
    queryKey: ["api/copy-trading/subscriptions"],
    queryFn: async () => {
      const res = await apiRequest<ApiResponse<CopyTradingSubscription[]>>(
        "GET",
        "api/copy-trading/subscriptions",
        undefined,
        undefined,
        "crypto"
      );
      return res.data ?? [];
    },
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["api/copy-trading"] });
    queryClient.invalidateQueries({ queryKey: ["api/master-strategies"] });
  };

  const subscribeMutation = useMutation({
    mutationFn: async (values: SubscribeFormValues) =>
      apiRequest(
        "POST",
        "api/copy-trading/subscribe",
        {
          masterStrategyId: subscribeTarget?._id,
          ...formToPayload(values),
        },
        undefined,
        "crypto"
      ),
    onSuccess: () => {
      invalidate();
      setSubscribeTarget(null);
      subscribeForm.reset(emptySubscribe);
      toast({ title: "Subscribed", description: "You are now copying this master strategy" });
    },
    onError: (error: any) => {
      toast({
        title: "Subscription failed",
        description: error?.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (values: SubscriptionUpdateValues) =>
      apiRequest(
        "PUT",
        `api/copy-trading/subscription/${editTarget?.masterStrategyId}`,
        {
          isEnabled: values.isEnabled,
          ...formToPayload(values),
        },
        undefined,
        "crypto"
      ),
    onSuccess: () => {
      invalidate();
      setEditTarget(null);
      toast({ title: "Success", description: "Subscription settings updated" });
    },
    onError: (error: any) => {
      toast({
        title: "Update failed",
        description: error?.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  const unsubscribeMutation = useMutation({
    mutationFn: async (masterId: string) =>
      apiRequest(
        "DELETE",
        `api/copy-trading/unsubscribe/${masterId}`,
        undefined,
        undefined,
        "crypto"
      ),
    onSuccess: () => {
      invalidate();
      toast({ title: "Unsubscribed", description: "No longer copying this strategy" });
    },
    onError: (error: any) => {
      toast({
        title: "Unsubscribe failed",
        description: error?.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  const openSubscribe = (strategy: CopyTradingStrategy) => {
    setSubscribeTarget(strategy);
    subscribeForm.reset(emptySubscribe);
  };

  const openEdit = (subscription: CopyTradingSubscription) => {
    setEditTarget(subscription);
    editForm.reset({
      isEnabled: subscription.isEnabled,
      capitalAllocation: subscription.capitalAllocation ?? 100,
      maxPositionSize: percentToForm(subscription.maxPositionSize),
      stopLossOverride: percentToForm(subscription.stopLossOverride),
      trailingStopOverride: percentToForm(subscription.trailingStopOverride),
    });
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="available">
        <TabsList>
          <TabsTrigger value="available">Available Strategies</TabsTrigger>
          <TabsTrigger value="subscriptions">
            My Subscriptions ({subscriptions?.length ?? 0})
          </TabsTrigger>
        </TabsList>

        {/* ── Available ─────────────────────────────────────────── */}
        <TabsContent value="available">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Copy className="w-5 h-5" /> Master strategies open for copying
              </CardTitle>
              <CardDescription>
                Subscribing mirrors an admin-owned master strategy using a share of your capital.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto border rounded-md">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-left">
                    <tr>
                      <th className="px-3 py-2 font-medium">Strategy</th>
                      <th className="px-3 py-2 font-medium">Refresh (s)</th>
                      <th className="px-3 py-2 font-medium">Followers</th>
                      <th className="px-3 py-2 font-medium">Min capital</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {availableLoading ? (
                      <tr>
                        <td colSpan={6} className="text-center py-6 text-muted-foreground">
                          Loading...
                        </td>
                      </tr>
                    ) : !available?.length ? (
                      <tr>
                        <td colSpan={6} className="text-center py-6 text-muted-foreground">
                          No master strategies available yet
                        </td>
                      </tr>
                    ) : (
                      available.map((strategy) => (
                        <tr key={strategy._id} className="border-t hover:bg-muted/50">
                          <td className="px-3 py-2">
                            <div className="font-medium">{strategy.name}</div>
                            {strategy.description && (
                              <div className="text-xs text-gray-500 truncate max-w-sm">
                                {strategy.description}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2">{strategy.refreshInterval}</td>
                          <td className="px-3 py-2">
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              {strategy.subscriber_count}
                              {strategy.maxFollowers != null ? ` / ${strategy.maxFollowers}` : ""}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            {strategy.minCapital != null ? strategy.minCapital : "—"}
                          </td>
                          <td className="px-3 py-2">
                            {strategy.already_subscribed ? (
                              <Badge className="bg-green-100 text-green-700 hover:bg-green-100">
                                <BadgeCheck className="w-3 h-3 mr-1" /> Subscribed
                              </Badge>
                            ) : strategy.can_subscribe ? (
                              <Badge variant="outline">Open</Badge>
                            ) : (
                              <Badge variant="secondary">Full</Badge>
                            )}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <Button
                              size="sm"
                              disabled={strategy.already_subscribed || !strategy.can_subscribe}
                              onClick={() => openSubscribe(strategy)}
                            >
                              Subscribe
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Subscriptions ─────────────────────────────────────── */}
        <TabsContent value="subscriptions">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings2 className="w-5 h-5" /> My subscriptions
              </CardTitle>
              <CardDescription>
                Adjust how much capital each strategy may use, pause it, or unsubscribe.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto border rounded-md">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-left">
                    <tr>
                      <th className="px-3 py-2 font-medium">Strategy</th>
                      <th className="px-3 py-2 font-medium">Allocation</th>
                      <th className="px-3 py-2 font-medium">Overrides</th>
                      <th className="px-3 py-2 font-medium">Trades</th>
                      <th className="px-3 py-2 font-medium">PnL</th>
                      <th className="px-3 py-2 font-medium">Enabled</th>
                      <th className="px-3 py-2 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subscriptionsLoading ? (
                      <tr>
                        <td colSpan={7} className="text-center py-6 text-muted-foreground">
                          Loading...
                        </td>
                      </tr>
                    ) : !subscriptions?.length ? (
                      <tr>
                        <td colSpan={7} className="text-center py-6 text-muted-foreground">
                          You are not subscribed to any strategy
                        </td>
                      </tr>
                    ) : (
                      subscriptions.map((subscription) => (
                        <tr key={subscription._id} className="border-t hover:bg-muted/50">
                          <td className="px-3 py-2">
                            <div className="font-medium">
                              {subscription.master_strategy_name || subscription.masterStrategyId}
                            </div>
                            {subscription.master_strategy_active === false && (
                              <Badge variant="secondary" className="mt-1">
                                Master inactive
                              </Badge>
                            )}
                          </td>
                          <td className="px-3 py-2">{subscription.capitalAllocation}%</td>
                          <td className="px-3 py-2 text-xs text-gray-500">
                            {[
                              subscription.maxPositionSize != null &&
                                `max ${subscription.maxPositionSize}`,
                              subscription.stopLossOverride != null && `sl ${subscription.stopLossOverride}%`,
                              subscription.trailingStopOverride != null &&
                                `trail ${subscription.trailingStopOverride}%`,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "—"}
                          </td>
                          <td className="px-3 py-2">{subscription.totalTrades}</td>
                          <td
                            className={`px-3 py-2 ${
                              subscription.totalPnl > 0
                                ? "text-green-600"
                                : subscription.totalPnl < 0
                                ? "text-red-600"
                                : ""
                            }`}
                          >
                            {subscription.totalPnl}
                          </td>
                          <td className="px-3 py-2">
                            <Badge
                              className={
                                subscription.isEnabled && subscription.isActive
                                  ? "bg-green-100 text-green-700 hover:bg-green-100"
                                  : "bg-gray-100 text-gray-600 hover:bg-gray-100"
                              }
                            >
                              {subscription.isEnabled && subscription.isActive ? "On" : "Off"}
                            </Badge>
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEdit(subscription)}
                                aria-label="Edit settings"
                              >
                                <Settings2 className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={unsubscribeMutation.isPending}
                                onClick={() =>
                                  unsubscribeMutation.mutate(subscription.masterStrategyId)
                                }
                                aria-label="Unsubscribe"
                              >
                                <Trash2 className="w-4 h-4 text-red-500" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Subscribe dialog */}
      <Dialog
        open={!!subscribeTarget}
        onOpenChange={(open) => {
          if (!open) setSubscribeTarget(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Subscribe to {subscribeTarget?.name}</DialogTitle>
            <DialogDescription>
              Choose how much of your capital this master strategy may use.
            </DialogDescription>
          </DialogHeader>
          <Form {...subscribeForm}>
            <form
              onSubmit={subscribeForm.handleSubmit((values) => subscribeMutation.mutate(values))}
              className="space-y-4"
            >
              <OverrideFields control={subscribeForm.control} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setSubscribeTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={subscribeMutation.isPending}>
                  {subscribeMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Subscribing...
                    </>
                  ) : (
                    "Subscribe"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit subscription dialog */}
      <Dialog
        open={!!editTarget}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Settings for {editTarget?.master_strategy_name || editTarget?.masterStrategyId}
            </DialogTitle>
            <DialogDescription>
              Overrides apply only to your subscription; the master strategy itself is unchanged.
            </DialogDescription>
          </DialogHeader>
          <Form {...editForm}>
            <form
              onSubmit={editForm.handleSubmit((values) => updateMutation.mutate(values))}
              className="space-y-4"
            >
              <FormField
                control={editForm.control}
                name="isEnabled"
                render={({ field }) => (
                  <div className="flex items-center justify-between border rounded-lg px-3 py-2">
                    <span className="text-sm font-medium">Copy trades</span>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </div>
                )}
              />
              <OverrideFields control={editForm.control} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...
                    </>
                  ) : (
                    "Save"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

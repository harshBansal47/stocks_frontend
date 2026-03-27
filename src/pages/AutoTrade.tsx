import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray, UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Play, Settings, RotateCcw, X, Pause, Plus, Edit, Save, ChevronDown, ChevronUp, Power } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "../components/ui/form";
import { Select, SelectContent, SelectTrigger, SelectItem, SelectValue } from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import { useToast } from "../hooks/useToast";
import { apiRequest } from "../components/lib/queryClient";
import { useAuth } from "../components/features/AuthContext";
import { ApiResponse } from "../components/lib/utils";
import { FilterApiSchema } from "./manual-testing";
import { OrderSettingsFormData } from "./order-settings";
import { Bucket } from "./bucket-management";
import { Checkbox } from "../components/ui/checkbox";
import { useCallback, useRef, useState } from "react";
import FilterConfigurationForm from "../components/FilterConfigFormAutoTrade";
import { timeOptions } from "../utilities/util";
import EditableStrategy from "../components/EditStrategyFormProps";
import { UserFormData } from "./user-management";

const filterConfigSchema = z.object({
  filterId: z.string().min(1, "Filter is required"),
  bucketIds: z.array(z.string()).min(1, "At least one bucket is required"),
  timeInMinutes: z.number().min(5).max(2880),
  orderSettingId: z.string().min(1, "Order setting is required"),
  exitFilterIds: z.array(z.string()).optional(),
});

export const strategySchema = z.object({
  _id: z.string().optional(),
  userId: z.string(),
  name: z.string().min(1, "Name is required"),
  filterConfigs: z.array(filterConfigSchema).min(1, "At least one filter configuration is required"),
  refreshInterval: z.number().int().min(1, "Must be at least 1 second"),
  tradingEnabled: z.boolean(),
  trailingEnabled: z.boolean(),
  autoCutoffEnabled: z.boolean()
});

export type FilterConfigFormData = z.infer<typeof filterConfigSchema>;
export type StrategyFormData = z.infer<typeof strategySchema>;



const defaultStrategyValues: StrategyFormData = {
  name: "",
  userId: "",
  filterConfigs: [
    {
      filterId: "",
      bucketIds: [],
      timeInMinutes: 60,
      orderSettingId: "",
      exitFilterIds: [],
    },
  ],
  refreshInterval: 60,
  tradingEnabled: false,
  autoCutoffEnabled: false,
  trailingEnabled: false,
};

export type BotDetail = {
  bot_id: string;
  name: string;
  strategy_type: string;
  refresh_interval: number;
}

export interface AutoTradeRunningStatusResponse {
  status: "success";
  user_id: string;
  running_bot_ids: string[];
  details: BotDetail[];
}

interface CutoffStatusResponse {
  user_id: string;
  cutoff_running: boolean;
}

export default function AutoTrade() {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingStrategyId, setEditingStrategyId] = useState<string | null>(null);
  const [expandedStrategies, setExpandedStrategies] = useState<Set<string>>(new Set());
  const [showCopyTrading, setShowCopyTrading] = useState(false);
  const [copyTradingLinks, setCopyTradingLinks] = useState<Record<string, string>>({});

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, currentTradingMode } = useAuth();

  // Create form for new strategies
  const createForm = useForm({
    resolver: zodResolver(strategySchema),
    defaultValues: defaultStrategyValues,
  });

  const { fields: createFields, append: createAppend, remove: createRemove } = useFieldArray({
    control: createForm.control,
    name: "filterConfigs",
  });

  // Data fetching queries
  // 🔹 Data Fetching Queries
  const { data: orderSettings, isLoading: orderSettingsLoading } = useQuery({
    queryKey: ["api/order-settings", user?.userId, currentTradingMode],
    queryFn: async () => {
      if (!user?.userId || !user?.role) return [];
      const url = `api/order-settings?userId=${user.userId}&role=${user.role}&category=${currentTradingMode}`;
      const res = await apiRequest<ApiResponse<OrderSettingsFormData[]>>("GET", url);
      return res.data;
    },
    enabled: !!user?.userId && !!user?.role,
  });

  const { data: buckets, isLoading: bucketsLoading } = useQuery({
    queryKey: ["api/buckets", user?.userId, user?.role, currentTradingMode],
    queryFn: async () => {
      if (!user?.userId || !user?.role || !currentTradingMode) return [];
      const url = `api/buckets?userId=${user.userId}&role=${user.role}&category=${currentTradingMode}`;
      const res = await apiRequest<ApiResponse<Bucket[]>>("GET", url);
      return res.data;
    },
    enabled: !!user?.userId && !!user?.role && !!currentTradingMode,
  });

  const { data: filters, isLoading: filterLoading } = useQuery({
    queryKey: ["api/filters", currentTradingMode],
    queryFn: async () => {
      const params = new URLSearchParams({ category: currentTradingMode, code: "0" });
      const res = await apiRequest<ApiResponse<FilterApiSchema[]>>("GET", `api/filters?${params}`);
      return res.data;
    },
    enabled: !!currentTradingMode,
  });

  const { data: strategies, isLoading: strategiesLoading } = useQuery({
    queryKey: ["api/auto-trade-strategies", user?.userId, user?.role, currentTradingMode],
    queryFn: async () => {
      if (!user?.userId || !user?.role || !currentTradingMode) return [];
      const url = `api/auto-trade-strategies?userId=${user.userId}&role=${user.role}&category=${currentTradingMode}`;
      const res = await apiRequest<ApiResponse<StrategyFormData[]>>("GET", url);
      return res.data;
    },
    enabled: !!user?.userId && !!user?.role && !!currentTradingMode,
  });
  const { data: running_bots } = useQuery({
    queryKey: ["api/auto-trade-running-status", currentTradingMode],
    queryFn: async () => {
      // No need to pass userId - it's extracted from the JWT token on the backend
      const url = "api/auto-trade-running-status";
      const res = await apiRequest<ApiResponse<AutoTradeRunningStatusResponse>>(
        "GET",
        url,
        undefined,
        undefined,
        currentTradingMode
      );
      return res.data;
    },
    enabled: !!user?.userId && !!currentTradingMode,
  });

  // 🔹 Trading Status for All Strategies
  const { data: tradingStatus, isLoading: tradingStatusLoading } = useQuery({
    queryKey: ["api/auto-trade-trading-status", user?.userId, currentTradingMode],
    queryFn: async () => {
      if (!user?.userId) return {};
      const url = `api/auto-trade-trading-status/${user.userId}?category=${currentTradingMode}`;
      const res = await apiRequest<ApiResponse<{ strategyId: string; tradingEnabled: boolean }[]>>("GET", url);

      // Convert array → dictionary
      return res.data.reduce((acc, item) => {
        acc[item.strategyId] = item.tradingEnabled;
        return acc;
      }, {} as { [strategyId: string]: boolean });
    },
    enabled: !!user?.userId && !!currentTradingMode,
  });


  const { data: existingLinks } = useQuery({
    queryKey: ["api/copy-trading/links", user?.userId],
    queryFn: async () => {
      const res = await apiRequest<ApiResponse<{ followerId: string; strategyId: string }[]>>(
        "GET",
        `api/copy-trading/links?leaderId=${user?.userId}&category=${currentTradingMode}`
      );
      // hydrate local state
      const map: Record<string, string> = {};
      res.data.forEach((l) => { map[l.followerId] = l.strategyId; });
      setCopyTradingLinks(map);
      return res.data;
    },
    enabled: !!user?.userId && user?.role === "admin",
  });

  // Query: fetch users who have copyTrading enabled
  const { data: copyTradingUsers } = useQuery({
    queryKey: ["api/users/copy-trading-enabled"],
    queryFn: async () => {
      const res = await apiRequest<ApiResponse<UserFormData[]>>("GET", "api/users", undefined, undefined, "stocks");
      return res.data;
    },
    enabled: user?.role === "admin",
  });

  // Mutation: save copy trading link (follower → strategy)
  const saveCopyTradingLinkMutation = useMutation({
    mutationFn: (data: { followerId: string; strategyId: string; enabled: boolean }) =>
      apiRequest("POST", "api/copy-trading/link", {
        ...data,
        leaderId: user?.userId,
        category: currentTradingMode,
      }),
    onSuccess: () => {
      toast({ title: "Success", description: "Copy trading link updated" });
      queryClient.invalidateQueries({ queryKey: ["api/copy-trading/links"] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: "Failed to update copy trading link", variant: "destructive" });
    }
  });




  // 🔹 Mutations
  const saveStrategyMutation = useMutation({
    mutationFn: (data: StrategyFormData & { isEdit?: boolean; strategyId?: string }) => {
      if (!user?.userId || !user?.role) {
        throw new Error("Missing user context");
      }

      const payload = {
        ...data,
        userId: user.userId,
        userRole: user.role,
        category: currentTradingMode,
      };

      return data.isEdit && data.strategyId
        ? apiRequest("PUT", `api/auto-trade-strategies/${data.strategyId}`, payload)
        : apiRequest("POST", "api/auto-trade-strategies", payload);
    },

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["api/auto-trade-strategies"] });

      if (variables.isEdit) {
        setEditingStrategyId(null);
      } else {
        createForm.reset(defaultStrategyValues);
        setShowCreateForm(false);
      }

      toast({
        title: "Success",
        description: "Strategy saved successfully",
      });
    },

    onError: (error: any) => {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to save strategy";

      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!user?.userId || !user?.role) throw new Error("Missing user context");
      const url = `/api/auto-trade-strategies/${id}?userId=${user.userId}&userRole=${user.role}`;
      return apiRequest("DELETE", url);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api/auto-trade-strategies"] });
      toast({ title: "Success", description: "Strategy deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message || "Failed to delete strategy", variant: "destructive" });
    },
  });
  const toggleStrategyMutation = useMutation({
    mutationFn: async (id: string) => {
      // No need to send userId in the body anymore - it comes from the JWT token
      return apiRequest(
        "PUT",
        `api/run-auto-trade-strategies/${id}`,
        undefined, // No body needed
        undefined,
        currentTradingMode
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api/auto-trade-strategies"] });
      queryClient.invalidateQueries({ queryKey: ["api/auto-trade-running-status", user?.userId] });
      toast({
        title: "Success",
        description: "Strategy status updated successfully"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to update strategy status",
        variant: "destructive"
      });
    },
  });

  const toggleTradingMutation = useMutation({
    mutationFn: async ({ strategyId, tradingEnabled }: { strategyId: string; tradingEnabled: boolean }) => {
      if (!user?.userId) throw new Error("User ID not found");
      return apiRequest("PUT", `api/auto-trade-strategies/${strategyId}/trading-enabled`, {
        userId: user.userId,
        tradingEnabled,
      }, undefined, currentTradingMode);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api/auto-trade-strategies", user?.userId] });
      toast({ title: "Success", description: "Trading status updated" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update trading status", variant: "destructive" });
    },
  });


  // 🔹 Fix the cutoff status query
  const { data: cutoffStatus, isLoading: cutoffStatusLoading } = useQuery({
    queryKey: ["api/auto-cutoff-status", user?.userId, currentTradingMode],
    queryFn: async () => {
      if (!user?.userId) return null;
      const response = await apiRequest<ApiResponse<CutoffStatusResponse>>(
        "GET",
        `api/auto-cutoff/status/${user?.userId}`,  // ✅ Fixed endpoint
        undefined,
        undefined,
        currentTradingMode
      );
      return response.data;
    },
    enabled: !!user?.userId,
  });

  // 🔹 Fix the cutoff toggle mutation (user-level, not strategy-level)
  const toggleCutoffMutation = useMutation({
    mutationFn: async ({ enabled }: { enabled: boolean }) => {
      if (!user?.userId) throw new Error("User ID not found");

      const endpoint = enabled
        ? `api/auto-cutoff/start`   // ✅ No strategyId
        : `api/auto-cutoff/stop`;   // ✅ No strategyId

      return apiRequest(
        "POST",
        endpoint,
        { userId: user.userId },  // ✅ Only userId needed
        undefined,
        currentTradingMode
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api/auto-cutoff-status"] });
      toast({ title: "Success", description: "Auto-cutoff status updated" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update auto cutoff", variant: "destructive" });
    }
  });


  // 🔹 Helpers
  const toggleStrategyExpansion = useCallback((strategyId: string) => {
    setExpandedStrategies(prev => {
      const next = new Set(prev);
      next.has(strategyId) ? next.delete(strategyId) : next.add(strategyId);
      return next;
    });
  }, []);
  const startEditing = (strategyId: string) => {
    setEditingStrategyId(strategyId);
  };

  const cancelEditing = () => {
    setEditingStrategyId(null);
  };

  const onCreateSubmit = useCallback((data: StrategyFormData) => {
    saveStrategyMutation.mutate({ ...data, isEdit: false });
  }, [saveStrategyMutation]);

  const onEditSubmit = useCallback((strategyId: string, data: StrategyFormData) => {
    console.log("editing strategy", strategyId, data)
    saveStrategyMutation.mutate({ ...data, isEdit: true, strategyId });
  }, [saveStrategyMutation]);

  const activeStrategies = strategies?.filter((s: any) => running_bots?.details.includes(s._id)) || [];
  const isLoading = strategiesLoading || bucketsLoading || filterLoading || orderSettingsLoading;



  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-2">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-4 sm:p-2">
          {/* Mobile: Stacked layout */}
          <div className="block sm:hidden space-y-4">
            <div className="text-center">
              <h1 className="text-xl font-bold text-gray-900">Auto Trade Strategies</h1>
              <p className="text-gray-600 mt-1 text-sm">Manage your automated trading strategies</p>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${running_bots?.running_bot_ids && running_bots.running_bot_ids.length > 0 ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                <span className="text-xs font-medium">
                  {running_bots?.running_bot_ids && running_bots.running_bot_ids.length > 0 ? 'Active' : 'Inactive'}
                </span>
              </div>

              <Button
                onClick={() => setShowCreateForm(!showCreateForm)}
                className="bg-gray-200 hover:bg-gray-300 flex items-center gap-2"
                size="sm"
              >
                <Plus className="w-3 h-3" />
                {showCreateForm ? 'Hide' : 'Create'}
              </Button>
            </div>
          </div>

          {/* Desktop: Side-by-side layout */}
          <div className="hidden sm:flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Auto Trade Strategies</h1>
              <p className="text-gray-600 mt-1">Manage and monitor your automated trading strategies</p>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${running_bots?.running_bot_ids && running_bots.running_bot_ids.length > 0 ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                <span className="text-sm font-medium">
                  {running_bots?.running_bot_ids && running_bots.running_bot_ids.length > 0 ? 'System Active' : 'System Inactive'}
                </span>
              </div>

              <div className="flex items-center gap-2 px-3 py-2 bg-gray-100 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Auto-Cutoff:</span>
                <Checkbox
                  checked={cutoffStatus?.cutoff_running ?? false}
                  onCheckedChange={(checked) => {
                    toggleCutoffMutation.mutate({
                      enabled: checked === true,
                    });
                  }}
                  disabled={cutoffStatusLoading || toggleCutoffMutation.isPending}
                />
                <Badge
                  variant={cutoffStatus?.cutoff_running ? "default" : "secondary"}
                  className="text-xs"
                >
                  {cutoffStatus?.cutoff_running ? "Active" : "Inactive"}
                </Badge>
              </div>

              <Button
                onClick={() => setShowCreateForm(!showCreateForm)}
                className="bg-gray-200 hover:bg-gray-300 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                {showCreateForm ? 'Hide Form' : 'Create Strategy'}
              </Button>
            </div>
          </div>
        </div>

        {/* Create Strategy Form */}
        {showCreateForm && (
          <Card className="shadow-lg border-0">
            <CardContent className="p-2">
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Create New Strategy</h2>
                <p className="text-gray-600">Configure your automated trading strategy</p>
              </div>

              <Form {...createForm}>
                <form onSubmit={createForm.handleSubmit(onCreateSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={createForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-base font-medium">Strategy Name</FormLabel>
                          <FormControl>
                            <input
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              placeholder="e.g., Crypto Momentum Strategy"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={createForm.control}
                      name="refreshInterval"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-base font-medium">Refresh Interval</FormLabel>
                          <Select value={field.value?.toString()}
                            onValueChange={(val) => {
                              const numValue = val ? parseInt(val) : undefined;
                              field.onChange(numValue);
                            }}>
                            <FormControl>
                              <SelectTrigger className="h-12">
                                <SelectValue placeholder="Choose refresh interval" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="15">15 seconds</SelectItem>
                              <SelectItem value="30">30 seconds</SelectItem>
                              <SelectItem value="60">1 minute</SelectItem>
                              <SelectItem value="300">5 minutes</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />



                    <FormField
                      control={createForm.control} // or editForm.control for edit
                      name="tradingEnabled"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center space-x-3 mt-4">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="font-normal">Enable Trading</FormLabel>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={createForm.control} // or editForm.control for edit
                    name="trailingEnabled"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 mt-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <FormLabel className="font-normal">Enable Traling</FormLabel>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={createForm.control}
                    name="autoCutoffEnabled"
                    render={({ field }) => (
                      <label className="flex flex-row items-center space-x-3 mt-4">
                        <Checkbox
                          checked={field.value as boolean}
                          onCheckedChange={field.onChange}
                        />
                        <FormLabel className="font-normal">Auto Cutoff</FormLabel>
                        <FormMessage />
                      </label>
                    )}
                  />

                  <FilterConfigurationForm
                    form={createForm}
                    fields={createFields}
                    append={createAppend}
                    remove={createRemove}
                    buckets={buckets}
                    orderSettings={orderSettings}
                    filters={filters}
                  />

                  <div className="flex gap-3 pt-4">
                    <Button
                      type="submit"
                      disabled={saveStrategyMutation.isPending}
                      className="bg-green-600 hover:bg-green-700 flex items-center gap-2"
                    >
                      <Save className="w-4 h-4" />
                      Create Strategy
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowCreateForm(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        )}

        {/* Strategies List */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">Your Strategies</h2>

          {strategies && strategies.length > 0 ? (
            strategies.map((strategy) => {
              if (!strategy || !strategy._id) return null;

              const isRunning = running_bots?.running_bot_ids?.includes(strategy._id);
              const isEditing = editingStrategyId === strategy._id;
              const isExpanded = expandedStrategies.has(strategy._id);

              if (isEditing) {
                return (
                  <EditableStrategy
                    key={strategy._id}
                    strategy={strategy}
                    onSave={onEditSubmit}
                    onCancel={cancelEditing}
                    buckets={buckets}
                    orderSettings={orderSettings}
                    filters={filters}
                    saveStrategyMutation={saveStrategyMutation}
                  />
                );
              }



              // Default card view (not editing)
              return (
                <Card key={strategy._id} className="shadow-md hover:shadow-lg transition-shadow">
                  <CardContent className="p-2">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      {/* Left side - Strategy info with inline trading toggle on mobile */}
                      <div className="flex items-center justify-between sm:block">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-base font-semibold text-gray-900 truncate sm:text-lg">
                            {strategy.name}
                          </h3>
                          <div className="flex items-center gap-3 mt-1">
                            <span className="text-xs text-gray-600 sm:text-sm">
                              {strategy.refreshInterval}s
                            </span>
                            <Badge
                              variant={isRunning ? "default" : "secondary"}
                              className={`text-xs ${isRunning ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                                }`}
                            >
                              {isRunning ? "Running" : "Stopped"}
                            </Badge>

                            {/* Mobile trading toggle */}
                            <div className="flex items-center gap-1 sm:hidden">
                              <span className="text-xs text-gray-600">Trade:</span>
                              <Checkbox
                                checked={tradingStatus?.[strategy._id!] ?? strategy.tradingEnabled}
                                onCheckedChange={(checked) => {
                                  toggleTradingMutation.mutate({
                                    strategyId: strategy._id!,
                                    tradingEnabled: checked === true,
                                  });
                                }}
                                className="scale-75"
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right side - Actions */}
                      <div className="flex items-center justify-between sm:gap-4">

                        <Badge
                          variant={strategy.autoCutoffEnabled ? "default" : "secondary"}
                          className="text-xs scale-90"
                        >
                          {strategy.autoCutoffEnabled ? "Auto Cutoff" : "Manual"}
                        </Badge>

                        <Badge
                          variant={strategy.trailingEnabled ? "default" : "secondary"}
                          className="text-xs scale-90"
                        >
                          {strategy.trailingEnabled ? "Tailing Enabled" : "Trailing Disabled"}
                        </Badge>
                        {/* Desktop trading toggle */}
                        <div className="hidden sm:flex items-center gap-2">
                          <span className="text-sm text-gray-600">Trading:</span>
                          <Checkbox
                            checked={tradingStatus?.[strategy._id!] ?? strategy.tradingEnabled}
                            onCheckedChange={(checked) => {
                              toggleTradingMutation.mutate({
                                strategyId: strategy._id!,
                                tradingEnabled: checked === true,
                              });
                            }}
                          />
                        </div>

                        {/* Action buttons with tooltips */}
                        <div className="flex items-center gap-1 sm:gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleStrategyExpansion(strategy._id!)}
                            className="h-8 w-8 p-0 sm:h-9 sm:w-9"
                            title="Toggle details"
                          >
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => startEditing(strategy._id ?? "")}
                            className="h-8 w-8 p-0 sm:h-9 sm:w-9"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleStrategyMutation.mutate(strategy._id!)}
                            className="h-8 w-8 p-0 sm:h-9 sm:w-9"
                            disabled={toggleStrategyMutation.isPending}
                            title={isRunning ? "Pause" : "Start"}
                          >
                            {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={async () => {
                              if (isRunning) {
                                await toggleStrategyMutation.mutateAsync(strategy._id!);
                              }
                              deleteMutation.mutate(strategy._id!);
                            }}
                            disabled={deleteMutation.isPending}
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700 sm:h-9 sm:w-9"
                            title="Delete"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                    {isExpanded && (
                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-medium text-gray-900 text-sm">Filter Configurations</h4>
                          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                            {strategy.filterConfigs.length} filter(s)
                          </span>
                        </div>

                        <div className="space-y-2">
                          {strategy.filterConfigs.map((config, index) => {
                            const filter = filters?.find((f) => f.id === config.filterId);
                            const orderSetting = orderSettings?.find((o) => o.id === config.orderSettingId);
                            const selectedBuckets = buckets?.filter((b) => config.bucketIds.includes(b._id));
                            const timeLabel =
                              timeOptions.find((opt) => opt.value === config.timeInMinutes)?.label ||
                              `${config.timeInMinutes}m`;

                            return (
                              <div
                                key={index}
                                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 p-2 border border-gray-200 rounded-md bg-gray-50"
                              >
                                {/* Left side: Index + Filter name */}
                                <div className="flex items-center gap-2 min-w-[150px]">
                                  <span className="text-xs font-medium text-gray-500 bg-white px-2 py-0.5 rounded border">
                                    #{index + 1}
                                  </span>
                                  <span className="text-sm font-medium text-gray-900 truncate">
                                    {filter?.function_name || "Unknown Filter"}
                                  </span>

                                </div>

                                {/* Middle: order setting + cutoff */}
                                <div className="flex flex-wrap gap-3 text-xs text-gray-700">
                                  <span>
                                    <span className="font-medium">Setting:</span>{" "}
                                    {orderSetting?.name || "—"}
                                  </span>
                                  <span>
                                    <span className="font-medium">Cutoff:</span> {timeLabel}
                                  </span>
                                </div>

                                {/* Right side: Buckets */}
                                {selectedBuckets && selectedBuckets.length > 0 && (
                                  <div className="flex items-center gap-1 flex-wrap text-xs">
                                    <span className="font-medium text-gray-600">Buckets:</span>
                                    {selectedBuckets.slice(0, 3).map((bucket) => (
                                      <span
                                        key={bucket._id}
                                        className="inline-block bg-white border border-gray-300 rounded px-2 py-0.5 truncate max-w-[100px]"
                                        title={bucket.name}
                                      >
                                        {bucket.name}
                                      </span>
                                    ))}
                                    {selectedBuckets.length > 3 && (
                                      <span className="text-gray-500">+{selectedBuckets.length - 3}</span>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          ) : (
            <Card className="text-center py-12">
              <CardContent>
                <div className="text-gray-500">
                  <Settings className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <h3 className="text-lg font-medium mb-2">No strategies created yet</h3>
                  <p className="text-gray-400 mb-6">Create your first automated trading strategy to get started</p>
                  <Button onClick={() => setShowCreateForm(true)} className="bg-gray-300 hover:bg-gray-400">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Your First Strategy
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>



        {/* Copy Trading Panel - Admin Only */}
        {user?.role === "admin" && (
          <Card className="shadow-md border-blue-200">
            <CardContent className="p-4">
              <div
                className="flex items-center justify-between cursor-pointer"
                onClick={() => setShowCopyTrading((p) => !p)}
              >
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  <h3 className="text-lg font-semibold text-gray-900">Copy Trading</h3>
                  <Badge variant="secondary" className="text-xs">
                    {copyTradingUsers?.length || 0} eligible users
                  </Badge>
                </div>
                {showCopyTrading ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              </div>

              {showCopyTrading && (
                <div className="mt-4 space-y-3">
                  <p className="text-sm text-gray-500">
                    Assign your strategies to users who have copy trading enabled.
                    Their account will mirror the selected strategy's trades.
                  </p>

                  {!copyTradingUsers || copyTradingUsers.length === 0 ? (
                    <div className="text-center py-6 text-gray-400 text-sm border border-dashed rounded-lg">
                      No users have copy trading enabled. Enable it from User Management.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {/* Header row */}
                      <div className="grid grid-cols-3 gap-4 px-3 py-2 bg-gray-50 rounded text-xs font-medium text-gray-500 uppercase tracking-wide">
                        <span>Follower</span>
                        <span>Linked Strategy</span>
                        <span>Action</span>
                      </div>

                      {copyTradingUsers.map((follower: any) => {
                        const linkedStrategyId = copyTradingLinks[follower.id] || "";

                        return (
                          <div
                            key={follower.id}
                            className="grid grid-cols-3 gap-4 items-center px-3 py-3 border border-gray-200 rounded-lg bg-white hover:bg-gray-50 transition"
                          >
                            {/* User info */}
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                                <span className="text-blue-600 text-xs font-bold">
                                  {follower.email[0].toUpperCase()}
                                </span>
                              </div>
                              <span className="text-sm text-gray-700 truncate" title={follower.email}>
                                {follower.email}
                              </span>
                            </div>

                            {/* Strategy selector */}
                            <Select
                              value={linkedStrategyId}
                              onValueChange={(val) => {
                                setCopyTradingLinks((prev) => ({ ...prev, [follower.id]: val }));
                              }}
                            >
                              <SelectTrigger className="h-8 text-sm">
                                <SelectValue placeholder="Select strategy" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">— None —</SelectItem>
                                {strategies?.map((s: any) => (
                                  <SelectItem key={s._id} value={s._id}>
                                    {s.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>

                            {/* Save button */}
                            <Button
                              size="sm"
                              className="h-8 text-xs"
                              disabled={saveCopyTradingLinkMutation.isPending}
                              onClick={() => {
                                saveCopyTradingLinkMutation.mutate({
                                  followerId: follower.id,
                                  strategyId: linkedStrategyId === "none" ? "" : linkedStrategyId,
                                  enabled: linkedStrategyId !== "none" && !!linkedStrategyId,
                                });
                              }}
                            >
                              <Save className="w-3 h-3 mr-1" />
                              Save
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}
        {/* System Status and Emergency Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Live Status */}
          <Card className="shadow-md">
            <CardContent className="p-2">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Live Status</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg border border-green-200">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${running_bots?.running_bot_ids && running_bots.running_bot_ids.length > 0 ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                    <div>
                      <p className="font-medium text-gray-900">System Status</p>
                      <p className="text-sm text-gray-600">
                        {running_bots?.running_bot_ids?.length || 0} active strategies
                      </p>
                    </div>
                  </div>
                  <Badge
                    className={`px-3 py-1 ${running_bots?.running_bot_ids && running_bots.running_bot_ids.length > 0
                      ? "bg-green-100 text-green-800 border-green-200"
                      : "bg-red-100 text-red-800 border-red-200"
                      }`}
                  >
                    {running_bots?.running_bot_ids && running_bots.running_bot_ids.length > 0
                      ? "Active"
                      : "Inactive"}
                  </Badge>
                </div>

                {running_bots?.details && running_bots.details.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-medium text-gray-900 text-sm">Running Strategies:</h4>
                    {running_bots.details.map((bot) => (
                      <div key={bot.bot_id} className="flex items-center justify-between p-3 bg-white rounded border">
                        <span className="text-sm font-medium text-gray-900">{bot.name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500">{bot.refresh_interval}s</span>
                          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Emergency Controls */}
          <Card className="shadow-md border-red-200 bg-red-50">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-red-900 mb-4 flex items-center gap-2">
                <Power className="w-5 h-5" />
                Emergency Controls
              </h3>
              <div className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full border-orange-300 text-orange-700 hover:bg-orange-100 hover:border-orange-400 flex items-center gap-2"
                  onClick={() => {
                    activeStrategies.forEach((strategy) => {
                      if (strategy._id) {
                        toggleStrategyMutation.mutate(strategy._id);
                      }
                    });
                    toast({
                      title: "All Strategies Paused",
                      description: "You can restart them individually",
                    });
                  }}
                  disabled={activeStrategies.length === 0}
                >
                  <Pause className="w-4 h-4" />
                  Pause All Strategies
                </Button>

                <Button
                  variant="outline"
                  className="w-full border-gray-400 text-gray-700 hover:bg-gray-100 hover:border-gray-500 flex items-center gap-2"
                  onClick={() => {
                    toast({
                      title: "Position Closure",
                      description: "All open positions will be closed",
                    });
                  }}
                >
                  <RotateCcw className="w-4 h-4" />
                  Close All Positions
                </Button>

                <div className="text-xs text-red-600 mt-2 p-2 bg-red-100 rounded border border-red-200">
                  <strong>Warning:</strong> Use emergency controls only when necessary. These actions cannot be undone.
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-700">{strategies?.length || 0}</div>
              <div className="text-sm text-blue-600">Total Strategies</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-700">{running_bots?.running_bot_ids?.length || 0}</div>
              <div className="text-sm text-green-600">Active Strategies</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-700">{filters?.length || 0}</div>
              <div className="text-sm text-purple-600">Available Filters</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-orange-700">{buckets?.length || 0}</div>
              <div className="text-sm text-orange-600">Available Buckets</div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
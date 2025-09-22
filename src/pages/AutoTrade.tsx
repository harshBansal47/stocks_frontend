import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod";
import { Play, Settings, RotateCcw, X, Pause, Plus, Trash2 } from "lucide-react";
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

const filterConfigSchema = z.object({
  filterId: z.string().min(1, "Filter is required"),
  bucketIds: z.array(z.string()).min(1, "At least one bucket is required"),
  timeInMinutes: z.number().min(5).max(2880),
  autoCutoffEnabled: z.boolean(),
  orderSettingId: z.string().min(1, "Order setting is required"),
});

const strategySchema = z.object({
  _id: z.string().optional(),
  userId: z.string(),
  strategyType: z.string().optional(),
  name: z.string().min(1, "Name is required"),
  filterConfig: z.array(filterConfigSchema).min(1, "At least one filter configuration is required"),
  refreshInterval: z.string().min(1, "Refresh interval is required"),
});

type StrategyFormData = z.infer<typeof strategySchema>;
type FilterConfigFormData = z.infer<typeof filterConfigSchema>;

const timeOptions = [
  { value: 5, label: "5 minutes" },
  { value: 15, label: "15 minutes" },
  { value: 30, label: "30 minutes" },
  { value: 60, label: "1 hour" },
  { value: 120, label: "2 hours" },
  { value: 240, label: "4 hours" },
  { value: 480, label: "8 hours" },
  { value: 720, label: "12 hours" },
  { value: 1440, label: "1 day" },
  { value: 2880, label: "2 days" },
];

const defaultStrategyValues: StrategyFormData = {
  name: "",
  userId: "",
  strategyType: "",
  filterConfig: [
    {
      filterId: "",
      bucketIds: [],
      timeInMinutes: 60,
      autoCutoffEnabled: false,
      orderSettingId: "",
    },
  ],
  refreshInterval: "60",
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

export default function AutoTrade() {
  const [showForm, setShowForm] = useState(false);
  const [editingStrategy, setEditingStrategy] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, currentTradingMode } = useAuth()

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
      const api_url = `api/buckets?userId=${user.userId}&role=${user.role}&category=${currentTradingMode}`;
      const res = await apiRequest<ApiResponse<Bucket[]>>("GET", api_url);
      return res.data;
    },
  })

  const { data: filters, isLoading: filterLoading } = useQuery<FilterApiSchema[]>({
    queryKey: ["api/filters", currentTradingMode],
    queryFn: async () => {
      const params = new URLSearchParams({
        category: currentTradingMode,
        code: "0"
      });
      const res = await apiRequest<ApiResponse<FilterApiSchema[]>>(
        "GET",
        `api/filters?${params.toString()}`
      );
      return res.data;
    },
    enabled: !!currentTradingMode,
  });

  const form = useForm<StrategyFormData>({
    resolver: zodResolver(strategySchema),
    defaultValues: defaultStrategyValues,
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "filterConfig",
  });

  const saveStrategyMutation = useMutation({
    mutationFn: (data: StrategyFormData) => {
      if (!user?.userId || !user?.role) throw new Error("Missing user context");

      const payload = {
        ...data,
        userId: user.userId,
        userRole: user.role,
        category: currentTradingMode
      };

      if (editingStrategy && editingStrategy._id) {
        return apiRequest("PUT", `api/auto-trade-strategies/${editingStrategy._id}`, payload);
      } else {
        return apiRequest("POST", "api/auto-trade-strategies", payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api/auto-trade-strategies"] });
      setEditingStrategy(null);
      form.reset();
      setShowForm(false);
      toast({
        title: "Success",
        description: "Strategy saved successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save strategy",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!user?.userId || !user?.role) throw new Error("Missing user context");

      const url = `/api/auto-trade-strategies/${id}?userId=${user.userId}&userRole=${user.role}`;
      return await apiRequest("DELETE", url);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api/auto-trade-strategies"] });
      toast({
        title: "Success",
        description: "Strategy deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete strategy",
        variant: "destructive",
      });
    },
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
  
  const { data: running_bots } = useQuery<AutoTradeRunningStatusResponse | undefined>({
    queryKey: ["api/auto-trade-running-status", user?.userId, currentTradingMode],
    queryFn: async () => {
      if (!user?.userId) return undefined;
      const url = `api/auto-trade-running-status/${user.userId}`;
      const res = await apiRequest<ApiResponse<AutoTradeRunningStatusResponse>>("GET", url, undefined, undefined, currentTradingMode);
      return res.data;
    },
    enabled: !!user?.userId && !!currentTradingMode,
  });

  const toggleStrategyMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!user?.userId) {
        throw new Error("User ID not found");
      }
      return apiRequest("PUT", `api/auto-trade-strategies/${id}`, {
        userId: user.userId,
      }, undefined, currentTradingMode);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api/auto-trade-strategies"] });
      queryClient.invalidateQueries({ queryKey: ["api/auto-trade-running-status", user?.userId] });
      toast({
        title: "Success",
        description: "Strategy status updated",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update strategy status",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: StrategyFormData) => {
    saveStrategyMutation.mutate(data);
  };

  const handleCreateClick = () => {
    setEditingStrategy(null);
    form.reset(defaultStrategyValues);
    setShowForm(true);
  };

  const handleEdit = (strategy: StrategyFormData) => {
    setEditingStrategy(strategy);
    form.reset(strategy);
    setShowForm(true);
  }

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingStrategy(null);
    form.reset();
  };

  const activeStrategies = strategies?.filter((s: any) => running_bots?.running_bot_ids.includes(s._id)) || [];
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
    <div className="space-y-6">
      <Card>
        <CardContent >
          <div className="flex items-center justify-between mt-8 p-4 bg-white rounded-2xl shadow-sm border border-gray-200">
            <div>
              <p className="text-sm text-gray-500">
                Create Auto Trade Strategies
              </p>
            </div>
            <div className="flex space-x-3">
              <Button
                onClick={handleCreateClick}
                disabled={showForm}
                className="flex items-center px-4 py-2"
              >
                <Play className="w-5 h-5 mr-2" />
                <span className="text-sm font-medium">Create Strategy</span>
              </Button>
            </div>
          </div>

          {/* Strategy Configuration Form */}
          {showForm && (
            <Card className="mb-6">
              <CardContent className="pt-6">
                <h3 className="font-medium text-gray-900 mb-4">
                  {editingStrategy ? "Edit Strategy" : "Create Auto Trade Strategy"}
                </h3>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Strategy Name</FormLabel>
                          <FormControl>
                            <input
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                              placeholder="e.g., Crypto Momentum Strategy"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="refreshInterval"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Refresh Interval</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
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

                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <FormLabel>Filter Configurations</FormLabel>
                        <Button 
                          type="button" 
                          variant="outline" 
                          size="sm"
                          onClick={() => append({
                            filterId: "",
                            bucketIds: [],
                            timeInMinutes: 60,
                            autoCutoffEnabled: false,
                            orderSettingId: "",
                          })}
                        >
                          <Plus className="w-4 h-4 mr-1" /> Add Filter
                        </Button>
                      </div>

                      {fields.map((field, index) => (
                        <Card key={field.id} className="p-4 relative">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute top-2 right-2"
                            onClick={() => remove(index)}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                              control={form.control}
                              name={`filterConfig.${index}.filterId`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Filter</FormLabel>
                                  <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue placeholder="Select filter" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      {filters
                                        ?.slice()
                                        .sort((a, b) => a.function_name.localeCompare(b.function_name))
                                        .map((filter: any) => (
                                          <SelectItem key={filter.id} value={filter.id.toString()}>
                                            {filter.function_name}
                                          </SelectItem>
                                        ))}
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={form.control}
                              name={`filterConfig.${index}.orderSettingId`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Order Setting</FormLabel>
                                  <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue placeholder="Choose setting" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      {orderSettings?.map((setting: any) => (
                                        <SelectItem key={setting.id} value={setting.id.toString()}>
                                          {setting.name}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={form.control}
                              name={`filterConfig.${index}.timeInMinutes`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Cutoff Time</FormLabel>
                                  <Select 
                                    onValueChange={(value) => field.onChange(parseInt(value))} 
                                    value={field.value.toString()}
                                  >
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue placeholder="Select cutoff time" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      {timeOptions.map((option) => (
                                        <SelectItem key={option.value} value={option.value.toString()}>
                                          {option.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={form.control}
                              name={`filterConfig.${index}.bucketIds`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Buckets</FormLabel>
                                  <div className="h-32 overflow-y-auto border rounded-md p-2 space-y-1">
                                    {buckets
                                      ?.slice()
                                      .sort((a, b) => a.name.localeCompare(b.name))
                                      .map((bucket: any) => (
                                        <FormControl key={bucket._id}>
                                          <div className="flex items-center gap-2">
                                            <input
                                              type="checkbox"
                                              id={`bucket_${bucket._id}`}
                                              value={bucket._id}
                                              checked={field.value?.includes(bucket._id.toString())}
                                              onChange={(e) => {
                                                const checked = e.target.checked;
                                                const value = bucket._id.toString();
                                                if (checked) {
                                                  field.onChange([...(field.value || []), value]);
                                                } else {
                                                  field.onChange((field.value || []).filter((v: string) => v !== value));
                                                }
                                              }}
                                            />
                                            <label htmlFor={`bucket-$-${bucket._id}`} className="text-sm">
                                              {bucket.name}
                                            </label>
                                          </div>
                                        </FormControl>
                                      ))}
                                  </div>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={form.control}
                              name={`filterConfig.${index}.autoCutoffEnabled`}
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                                  <FormControl>
                                    <input
                                      type="checkbox"
                                      checked={field.value}
                                      onChange={field.onChange}
                                      className="w-4 h-4"
                                    />
                                  </FormControl>
                                  <FormLabel className="mt-0">Enable Auto Cutoff</FormLabel>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                        </Card>
                      ))}
                    </div>

                    <div className="flex space-x-3">
                      <Button
                        type="submit"
                        disabled={saveStrategyMutation.isPending}
                      >
                        {editingStrategy ? "Update Strategy" : "Create Strategy"}
                      </Button>
                      <Button type="button" variant="outline" onClick={handleCancelForm}>
                        Cancel
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      {/* Active Strategies and Live Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardContent className="pt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Active Strategies</h3>

            <div className="space-y-4">
              {strategies && strategies.length > 0 ? (
                strategies.map((strategy) => {
                  if (!strategy || !strategy._id) return null;
                  const id = strategy._id;
                  const isRunning = id !== undefined && running_bots?.running_bot_ids?.includes(strategy._id);
                  
                  return (
                    <Card key={strategy._id} className="border border-gray-200">
                      <CardContent className="pt-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <h4 className="font-medium text-gray-900">{strategy.name}</h4>
                            <Badge variant={isRunning ? "default" : "outline"}>
                              {isRunning ? "Running" : "Stopped"}
                            </Badge>
                          </div>
                          <div className="flex space-x-2">
                            <Button variant="ghost" size="sm" onClick={() => handleEdit(strategy)}>
                              <Settings className="w-4 h-4" />
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleStrategyMutation.mutate(id)}
                            >
                              {isRunning ? (
                                <Pause className="w-4 h-4 text-warning" />
                              ) : (
                                <Play className="w-4 h-4 text-success" />
                              )}
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={async () => {
                                if (isRunning) {
                                  await new Promise<void>((resolve, reject) => {
                                    toggleStrategyMutation.mutate(id, {
                                      onSuccess: () => resolve(),
                                      onError: () => reject(),
                                    });
                                  });
                                }
                                deleteMutation.mutate(id);
                              }}
                              disabled={deleteMutation.isPending}
                            >
                              <X className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </div>

                        <div className="mb-2">
                          <p className="text-gray-500 text-sm">Refresh Interval: {strategy.refreshInterval}s</p>
                        </div>

                        <div className="space-y-3">
                          <p className="text-gray-500 text-sm font-medium">Filter Configurations:</p>
                          {strategy.filterConfig.map((config, index) => {
                            const filter = filters?.find(f => f.id === config.filterId);
                            const orderSetting = orderSettings?.find(o => o.id === config.orderSettingId);
                            const selectedBuckets = buckets?.filter(b => config.bucketIds.includes(b._id));
                            
                            return (
                              <div key={index} className="pl-4 border-l-2 border-gray-200">
                                <p className="font-medium text-sm">{filter?.function_name || "Unknown Filter"}</p>
                                <div className="grid grid-cols-2 gap-2 text-sm text-gray-600 mt-1">
                                  <div>
                                    <span className="text-gray-500">Buckets: </span>
                                    {selectedBuckets?.map(b => b.name).join(", ") || "-"}
                                  </div>
                                  <div>
                                    <span className="text-gray-500">Order Setting: </span>
                                    {orderSetting?.name || "-"}
                                  </div>
                                  <div>
                                    <span className="text-gray-500">Cutoff Time: </span>
                                    {timeOptions.find(t => t.value === config.timeInMinutes)?.label || `${config.timeInMinutes} min`}
                                  </div>
                                  <div>
                                    <span className="text-gray-500">Auto Cutoff: </span>
                                    {config.autoCutoffEnabled ? "Enabled" : "Disabled"}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              ) : (
                <p className="text-gray-500 text-center py-8">No strategies created yet.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Live Status</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-success rounded-full animate-pulse"></div>
                  <span className="text-gray-700">System Status</span>
                </div>

                <Badge
                  className={`text-white ${running_bots?.running_bot_ids && running_bots.running_bot_ids.length > 0
                    ? "bg-green-600"
                    : "bg-red-600"
                    }`}
                >
                  {running_bots?.running_bot_ids && running_bots.running_bot_ids.length > 0
                    ? "Running"
                    : "Stopped"}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-red-50 border-red-200">
        <CardContent className="pt-6">
          <h3 className="text-lg font-semibold text-error mb-4">Emergency Controls</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button
              variant="outline"
              className="border-warning text-warning hover:bg-warning hover:text-gray-700"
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
              <Pause className="w-4 h-4 mr-2" />
              Pause Execution
            </Button>
            <Button
              variant="outline"
              className="border-gray-600 text-gray-600 hover:bg-gray-600 hover:text-white"
              onClick={() => {
                toast({
                  title: "Position Closure",
                  description: "All open positions will be closed",
                });
              }}
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Close All Positions
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
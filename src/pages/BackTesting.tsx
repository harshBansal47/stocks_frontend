import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Play, X, Download, Calendar, Clock } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "../components/ui/form";
import { Badge } from "../components/ui/badge";
import { Input } from "../components/ui/input";
import { Checkbox } from "../components/ui/checkbox";
import { useToast } from "../hooks/useToast";
import { apiRequest } from "../components/lib/queryClient";
import { useAuth } from "../components/features/AuthContext";
import { ApiResponse } from "../components/lib/utils";
import { FilterApiSchema } from "./manual-testing";
import { Bucket } from "./bucket-management";

export const backtestSchema = z.object({
  _id: z.string().optional(),
  userId: z.string(),
  category: z.enum(["stocks", "crypto"]),
  bucketIds: z.array(z.string()),
  filterIds: z.array(z.string()),
  startDate: z.string(),
  endDate: z.string(),
  autoIncrement: z.boolean(),
  totalAmount: z.number(),
  orderAmount: z.number(),
  target: z.number(),
  stopLoss: z.number(),
  exitFilterIds: z.array(z.string()).optional(),
  exitTimeMinutes: z.number().optional(),
})

export type BacktestFormData = z.infer<typeof backtestSchema>

export interface BacktestReport {
  _id: string;
  userId: string;
  name: string;
  status: "pending" | "completed" | "failed";
  createdAt: string;
  completedAt?: string;
  totalTrades: number;
  profitableTrades: number;
  totalProfit: number;
  winRate: number;
  maxDrawdown: number;
  sharpeRatio: number;
  downloadUrl?: string;
}



export default function Backtesting() {
  const [showForm, setShowForm] = useState(false);
  const [editingBacktest, setEditingBacktest] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, currentTradingMode } = useAuth();

  const { data: buckets, isLoading: bucketsLoading } = useQuery({
    queryKey: ["api/buckets", user?.userId, user?.role, currentTradingMode],
    queryFn: async () => {
      if (!user?.userId || !user?.role || !currentTradingMode) return [];
      const api_url = `api/buckets?userId=${user.userId}&role=${user.role}&category=${currentTradingMode}`;
      const res = await apiRequest<ApiResponse<Bucket[]>>("GET", api_url);
      return res.data;
    },
    enabled: !!user?.userId && !!user?.role && !!currentTradingMode,
  });

  const { data: filters, isLoading: filterLoading } = useQuery({
    queryKey: ["api/filters", currentTradingMode],
    queryFn: async () => {
      if (!currentTradingMode) return [];
      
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

const form = useForm<BacktestFormData>({
  resolver: zodResolver(backtestSchema),
  defaultValues: {
    _id: undefined,
    userId: "",          // required
    category: "stocks",  // must give one enum value

    bucketIds: [],
    filterIds: [],
    startDate: "",
    endDate: "",
    autoIncrement: false,
    totalAmount: 0,
    orderAmount: 0,
    target: 0,
    stopLoss: 0,

    // optional fields → set to undefined by default
    exitFilterIds: undefined,
    exitTimeMinutes: undefined,
  },
})




  const runBacktestMutation = useMutation({
    mutationFn: (data: BacktestFormData) => {
      if (!user?.userId || !user?.role) throw new Error("Missing user context");

      const payload = {
        ...data,
        userId: user.userId,
        userRole: user.role,
        category: currentTradingMode,
        bucketIds: data.bucketIds,
        filterIds: data.filterIds,
        exitFilterIds: data.exitFilterIds || [],
      };

      return apiRequest("POST", "api/backtests", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api/backtest-reports"] });
      setEditingBacktest(null);
      form.reset();
      setShowForm(false);
      toast({
        title: "Success",
        description: "Backtest started successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to start backtest",
        variant: "destructive",
      });
    },
  });

  const deleteBacktestMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!user?.userId || !user?.role) throw new Error("Missing user context");

      const url = `/api/backtests/${id}?userId=${user.userId}&userRole=${user.role}`;
      return await apiRequest("DELETE", url);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api/backtest-reports"] });
      toast({
        title: "Success",
        description: "Backtest deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete backtest",
        variant: "destructive",
      });
    },
  });

  const { data: backtestReports, isLoading: reportsLoading } = useQuery({
    queryKey: ["api/backtest-reports", user?.userId, user?.role, currentTradingMode],
    queryFn: async () => {
      if (!user?.userId || !user?.role || !currentTradingMode) return [];

      const url = `api/backtest-reports?userId=${user.userId}&role=${user.role}&category=${currentTradingMode}`;
      const res = await apiRequest<ApiResponse<BacktestReport[]>>("GET", url);
      return res.data;
    },
    enabled: !!user?.userId && !!user?.role && !!currentTradingMode,
  });

  const downloadReportMutation = useMutation({
    mutationFn: async (reportId: string) => {
      const url = `api/backtest-reports/${reportId}/download`;
      const res = await apiRequest<{ url: string }>("GET", url);
      return res.url;
    },
    onSuccess: (downloadUrl) => {
      window.open(downloadUrl, '_blank');
      toast({
        title: "Success",
        description: "Report download started",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to download report",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: BacktestFormData) => {
    const payload = editingBacktest ? { ...data, _id: editingBacktest._id } : data;
    runBacktestMutation.mutate(payload);
  };

  const handleEdit = (backtest: any) => {
    setEditingBacktest(backtest);
    form.reset({
      bucketIds: backtest.bucketIds,
      filterIds: backtest.filterIds,
      startDate: backtest.startDate,
      endDate: backtest.endDate,
      autoIncrement: backtest.autoIncrement,
      totalAmount: backtest.totalAmount,
      orderAmount: backtest.orderAmount,
      target: backtest.target,
      stopLoss: backtest.stopLoss,
      exitFilterIds: backtest.exitFilterIds || [],
      exitTimeMinutes: backtest.exitTimeMinutes,
    });
    setShowForm(true);
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingBacktest(null);
    form.reset();
  };

  const isLoading = bucketsLoading || filterLoading || reportsLoading;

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
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex space-x-3">
              <Button
                onClick={() => setShowForm(true)}
                disabled={showForm}
              >
                <Play className="w-4 h-4 mr-2" />
                New Backtest
              </Button>
            </div>
          </div>

          {/* Backtest Configuration Form */}
          {showForm && (
            <Card className="mb-6">
              <CardContent className="pt-6">
                <h3 className="font-medium text-gray-900 mb-4">
                  {editingBacktest ? "Edit Backtest" : "Create Backtest"}
                </h3>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="startDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Start Date</FormLabel>
                            <FormControl>
                              <Input type="date" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="endDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>End Date</FormLabel>
                            <FormControl>
                              <Input type="date" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="bucketIds"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Select Buckets</FormLabel>
                            <div className="h-48 overflow-y-auto border rounded-md p-2 space-y-2">
                              {buckets
                                ?.slice()
                                .sort((a, b) => a.name.localeCompare(b.name))
                                .map((bucket) => (
                                  <FormControl key={bucket._id}>
                                    <div className="flex items-center gap-2">
                                      <Checkbox
                                        id={`bucket-${bucket._id}`}
                                        checked={field.value?.includes(bucket._id.toString())}
                                        onCheckedChange={(checked) => {
                                          const value = bucket._id.toString();
                                          if (checked) {
                                            field.onChange([...(field.value || []), value]);
                                          } else {
                                            field.onChange((field.value || []).filter((v: string) => v !== value));
                                          }
                                        }}
                                      />
                                      <label htmlFor={`bucket-${bucket._id}`} className="text-sm">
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
                        name="filterIds"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Select Filters</FormLabel>
                            <div className="h-48 overflow-y-auto border rounded-md p-2 space-y-2">
                              {filters
                                ?.slice()
                                .sort((a, b) => a.function_name.localeCompare(b.function_name))
                                .map((filter:any) => (
                                  <FormControl key={filter.id}>
                                    <div className="flex items-center gap-2">
                                      <Checkbox
                                        id={`filter-${filter.id}`}
                                        checked={field.value?.includes(filter.id.toString())}
                                        onCheckedChange={(checked) => {
                                          const value = filter.id.toString();
                                          if (checked) {
                                            field.onChange([...(field.value || []), value]);
                                          } else {
                                            field.onChange((field.value || []).filter((v: string) => v !== value));
                                          }
                                        }}
                                      />
                                      <label htmlFor={`filter-${filter.id}`} className="text-sm">
                                        {filter.function_name}
                                      </label>
                                    </div>
                                  </FormControl>
                                ))}
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="totalAmount"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Total Amount (₹)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value))}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="orderAmount"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Order Amount (₹)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value))}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="autoIncrement"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0 pt-8">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Auto Increment</FormLabel>
                            </div>
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="border-t pt-4">
                      <h4 className="font-medium text-gray-900 mb-4">Optional Settings</h4>
                      
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="target"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Target (%)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.1"
                                  {...field}
                                  onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="stopLoss"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Stop Loss (%)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.1"
                                  {...field}
                                  onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="exitFilterIds"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Exit Filters</FormLabel>
                            <div className="h-32 overflow-y-auto border rounded-md p-2 space-y-2">
                              {filters
                                ?.slice()
                                .sort((a, b) => a.function_name.localeCompare(b.function_name))
                                .map((filter:any) => (
                                  <FormControl key={filter.id}>
                                    <div className="flex items-center gap-2">
                                      <Checkbox
                                        id={`exit-filter-${filter.id}`}
                                        checked={field.value?.includes(filter.id.toString())}
                                        onCheckedChange={(checked) => {
                                          const value = filter.id.toString();
                                          if (checked) {
                                            field.onChange([...(field.value || []), value]);
                                          } else {
                                            field.onChange((field.value || []).filter((v: string) => v !== value));
                                          }
                                        }}
                                      />
                                      <label htmlFor={`exit-filter-${filter.id}`} className="text-sm">
                                        {filter.function_name}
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
                        name="exitTimeMinutes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Exit Time (minutes)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                {...field}
                                onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="flex space-x-3">
                      <Button
                        type="submit"
                        disabled={runBacktestMutation.isPending}
                      >
                        {runBacktestMutation.isPending ? "Running..." : editingBacktest ? "Update Backtest" : "Run Backtest"}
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

      {/* Backtest Reports */}
      <Card>
        <CardContent className="pt-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Backtest Reports</h3>

          <div className="space-y-4">
            {backtestReports && backtestReports.length > 0 ? (
              backtestReports.map((report) => (
                <Card key={report._id} className="border border-gray-200">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <h4 className="font-medium text-gray-900">{report.name}</h4>
                        <Badge variant={
                          report.status === 'completed' ? 'default' :
                          report.status === 'pending' ? 'secondary' : 'destructive'
                        }>
                          {report.status}
                        </Badge>
                      </div>
                      <div className="flex space-x-2">
                        {report.status === 'completed' && report.downloadUrl && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => downloadReportMutation.mutate(report._id)}
                            disabled={downloadReportMutation.isPending}
                          >
                            <Download className="w-4 h-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteBacktestMutation.mutate(report._id)}
                          disabled={deleteBacktestMutation.isPending}
                        >
                          <X className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </div>

                    {report.status === 'completed' && (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-3">
                        <div>
                          <p className="text-gray-500">Total Trades</p>
                          <p className="font-medium">{report.totalTrades}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Win Rate</p>
                          <p className="font-medium">{report.winRate}%</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Total Profit</p>
                          <p className="font-medium">${report.totalProfit.toFixed(2)}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Sharpe Ratio</p>
                          <p className="font-medium">{report.sharpeRatio.toFixed(2)}</p>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-sm text-gray-500">
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4" />
                        <span>{new Date(report.createdAt).toLocaleDateString()}</span>
                      </div>
                      {report.completedAt && (
                        <div className="flex items-center space-x-2">
                          <Clock className="w-4 h-4" />
                          <span>{new Date(report.completedAt).toLocaleTimeString()}</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <p className="text-gray-500 text-center py-8">No backtest reports yet.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
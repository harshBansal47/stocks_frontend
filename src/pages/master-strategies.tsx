import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Activity,
  Cpu,
  Edit,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  Users,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/badge";
import { Switch } from "../components/ui/switch";
import { Textarea } from "../components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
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
import { MultiSelectPopover, MultiSelectItem } from "../components/MultiSelectPopover";
import { useAuth } from "../components/features/AuthContext";
import { useToast } from "../hooks/useToast";

const CRYPTO_CATEGORY = "crypto";

const filterConfigSchema = z.object({
  filterId: z.string().min(1, "Filter is required"),
  bucketIds: z.array(z.string()).min(1, "Select at least one bucket"),
  orderSettingId: z.string().min(1, "Order setting is required"),
  timeInMinutes: z.coerce
    .number({ invalid_type_error: "Required" })
    .int("Whole minutes")
    .min(5, "Minimum 5 minutes")
    .max(2880, "Maximum 2880 minutes"),
  exitFilterIds: z.array(z.string()),
});

const masterStrategySchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  refreshInterval: z.coerce
    .number({ invalid_type_error: "Required" })
    .int("Whole seconds")
    .min(5, "Minimum 5 seconds")
    .max(86400, "Maximum 86400 seconds"),
  category: z.enum(["crypto", "stocks"]),
  maxFollowers: z.string().optional(),
  minCapital: z.string().optional(),
  autoCutoffEnabled: z.boolean(),
  trailingEnabled: z.boolean(),
  isActive: z.boolean(),
  filterConfigs: z.array(filterConfigSchema).min(1, "Add at least one filter configuration"),
});

export type MasterStrategyFormValues = z.infer<typeof masterStrategySchema>;

export interface MasterStrategyFilterConfig {
  filterId: string;
  bucketIds: string[];
  orderSettingId: string;
  timeInMinutes: number;
  exitFilterIds?: string[];
}

export interface MasterStrategy {
  _id: string;
  name: string;
  description?: string | null;
  filterConfigs: MasterStrategyFilterConfig[];
  autoCutoffEnabled: boolean;
  refreshInterval: number;
  trailingEnabled: boolean;
  category: string;
  isActive: boolean;
  maxFollowers?: number | null;
  minCapital?: number | null;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
  subscriber_count?: number;
}

interface FilterOption {
  id: string;
  function_name: string;
}

interface BucketOption {
  _id: string;
  name: string;
}

interface OrderSettingOption {
  id?: string;
  _id?: string;
  name: string;
}

const emptyFormValues: MasterStrategyFormValues = {
  name: "",
  description: "",
  refreshInterval: 60,
  category: "crypto",
  maxFollowers: "",
  minCapital: "",
  autoCutoffEnabled: false,
  trailingEnabled: false,
  isActive: true,
  filterConfigs: [
    { filterId: "", bucketIds: [], orderSettingId: "", timeInMinutes: 60, exitFilterIds: [] },
  ],
};

function toFormValues(strategy?: MasterStrategy | null): MasterStrategyFormValues {
  if (!strategy) return emptyFormValues;
  return {
    name: strategy.name,
    description: strategy.description ?? "",
    refreshInterval: strategy.refreshInterval,
    category: (strategy.category as "crypto" | "stocks") || "crypto",
    maxFollowers: strategy.maxFollowers == null ? "" : String(strategy.maxFollowers),
    minCapital: strategy.minCapital == null ? "" : String(strategy.minCapital),
    autoCutoffEnabled: !!strategy.autoCutoffEnabled,
    trailingEnabled: !!strategy.trailingEnabled,
    isActive: !!strategy.isActive,
    filterConfigs: (strategy.filterConfigs ?? []).map((config) => ({
      filterId: config.filterId,
      bucketIds: config.bucketIds ?? [],
      orderSettingId: config.orderSettingId,
      timeInMinutes: config.timeInMinutes,
      exitFilterIds: config.exitFilterIds ?? [],
    })),
  };
}

export default function MasterStrategies() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<MasterStrategy | null>(null);

  const form = useForm<MasterStrategyFormValues>({
    resolver: zodResolver(masterStrategySchema),
    defaultValues: emptyFormValues,
  });
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "filterConfigs",
  });

  const { data: strategies, isLoading } = useQuery<MasterStrategy[]>({
    queryKey: ["api/master-strategies", "admin"],
    queryFn: async () => {
      const res = await apiRequest<ApiResponse<MasterStrategy[]>>(
        "GET",
        "api/master-strategies?active_only=false",
        undefined,
        undefined,
        "crypto"
      );
      return res.data ?? [];
    },
  });

  const { data: filters } = useQuery<FilterOption[]>({
    queryKey: ["api/filters", CRYPTO_CATEGORY, "master-strategies"],
    queryFn: async () => {
      const params = new URLSearchParams({ category: CRYPTO_CATEGORY, code: "0" });
      const res = await apiRequest<ApiResponse<FilterOption[]>>(
        "GET",
        `api/filters?${params.toString()}`
      );
      return res.data ?? [];
    },
  });

  const { data: buckets } = useQuery<BucketOption[]>({
    queryKey: ["api/buckets", user?.userId, user?.role, CRYPTO_CATEGORY],
    queryFn: async () => {
      if (!user?.userId || !user?.role) return [];
      const params = new URLSearchParams({
        userId: user.userId,
        role: user.role,
        category: CRYPTO_CATEGORY,
      });
      const res = await apiRequest<ApiResponse<BucketOption[]>>(
        "GET",
        `api/buckets?${params.toString()}`
      );
      return res.data ?? [];
    },
    enabled: !!user?.userId && !!user?.role,
  });

  const { data: orderSettings } = useQuery<OrderSettingOption[]>({
    queryKey: ["api/order-settings", user?.userId, user?.role, CRYPTO_CATEGORY],
    queryFn: async () => {
      if (!user?.userId || !user?.role) return [];
      const params = new URLSearchParams({
        userId: user.userId,
        role: user.role,
        category: CRYPTO_CATEGORY,
      });
      const res = await apiRequest<ApiResponse<OrderSettingOption[]>>(
        "GET",
        `api/order-settings?${params.toString()}`
      );
      return res.data ?? [];
    },
    enabled: !!user?.userId && !!user?.role,
  });

  const filterItems: MultiSelectItem[] = useMemo(
    () => (filters ?? []).filter((f) => f.id).map((f) => ({ id: f.id as string, label: f.function_name })),
    [filters]
  );
  const bucketItems: MultiSelectItem[] = useMemo(
    () => (buckets ?? []).map((b) => ({ id: b._id, label: b.name })),
    [buckets]
  );
  const orderSettingItems = useMemo(
    () => (orderSettings ?? []).map((o) => ({ id: o.id ?? o._id ?? "", label: o.name })),
    [orderSettings]
  );

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["api/master-strategies"] });

  const saveMutation = useMutation({
    mutationFn: async ({ id, values }: { id?: string; values: MasterStrategyFormValues }) => {
      const payload = {
        name: values.name,
        description: values.description || null,
        filterConfigs: values.filterConfigs,
        autoCutoffEnabled: values.autoCutoffEnabled,
        refreshInterval: values.refreshInterval,
        trailingEnabled: values.trailingEnabled,
        category: values.category,
        isActive: values.isActive,
        maxFollowers: values.maxFollowers?.trim() ? Number(values.maxFollowers) : null,
        minCapital: values.minCapital?.trim() ? Number(values.minCapital) : null,
      };
      return id
        ? apiRequest("PUT", `api/master-strategies/${id}`, payload, undefined, "crypto")
        : apiRequest("POST", "api/master-strategies", payload, undefined, "crypto");
    },
    onSuccess: () => {
      invalidate();
      setDialogOpen(false);
      setEditing(null);
      form.reset(emptyFormValues);
      toast({
        title: "Success",
        description: editing ? "Master strategy updated" : "Master strategy created",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Save failed",
        description: error?.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) =>
      apiRequest("DELETE", `api/master-strategies/${id}`, undefined, undefined, "crypto"),
    onSuccess: () => {
      invalidate();
      toast({ title: "Success", description: "Master strategy deactivated" });
    },
    onError: (error: any) => {
      toast({
        title: "Delete failed",
        description: error?.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  const openCreate = () => {
    setEditing(null);
    form.reset(emptyFormValues);
    setDialogOpen(true);
  };

  const openEdit = (strategy: MasterStrategy) => {
    setEditing(strategy);
    form.reset(toFormValues(strategy));
    setDialogOpen(true);
  };

  const onSubmit = (values: MasterStrategyFormValues) =>
    saveMutation.mutate({ id: editing?._id, values });

  if (isLoading) return <div className="p-4">Loading...</div>;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Cpu className="w-5 h-5" /> Master Strategies
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={invalidate}>
                <RefreshCw className="w-4 h-4 mr-1" /> Refresh
              </Button>
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-4 h-4 mr-1" /> New Strategy
              </Button>
            </div>
          </CardTitle>
          <CardDescription>
            Admin-owned strategies that followers can subscribe to. Deleting one also cancels every
            subscription it has.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto border rounded-md">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left">
                <tr>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Category</th>
                  <th className="px-3 py-2 font-medium">Refresh (s)</th>
                  <th className="px-3 py-2 font-medium">Filters</th>
                  <th className="px-3 py-2 font-medium">Followers</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {!strategies?.length ? (
                  <tr>
                    <td colSpan={7} className="text-center py-6 text-muted-foreground">
                      No master strategies yet
                    </td>
                  </tr>
                ) : (
                  strategies.map((strategy) => (
                    <tr key={strategy._id} className="border-t hover:bg-muted/50">
                      <td className="px-3 py-2">
                        <div className="font-medium">{strategy.name}</div>
                        {strategy.description && (
                          <div className="text-xs text-gray-500 truncate max-w-xs">
                            {strategy.description}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <Badge variant="outline">{strategy.category}</Badge>
                      </td>
                      <td className="px-3 py-2">{strategy.refreshInterval}</td>
                      <td className="px-3 py-2">{strategy.filterConfigs?.length ?? 0}</td>
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {strategy.subscriber_count ?? 0}
                          {strategy.maxFollowers != null ? ` / ${strategy.maxFollowers}` : ""}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <Badge
                          className={
                            strategy.isActive
                              ? "bg-green-100 text-green-700 hover:bg-green-100"
                              : "bg-gray-100 text-gray-600 hover:bg-gray-100"
                          }
                        >
                          {strategy.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(strategy)}
                            aria-label="Edit"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={deleteMutation.isPending}
                            onClick={() => deleteMutation.mutate(strategy._id)}
                            aria-label="Deactivate"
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Master Strategy" : "New Master Strategy"}</DialogTitle>
            <DialogDescription>
              Each filter configuration tells the trading cycle which filter, buckets and order
              setting to run, and how often.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Momentum Swing" {...field} />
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
                      <FormLabel>Refresh interval (seconds)</FormLabel>
                      <FormControl>
                        <Input type="number" min={5} max={86400} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder="What does this strategy trade?"
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="maxFollowers"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Max followers (blank = unlimited)</FormLabel>
                      <FormControl>
                        <Input type="number" min={1} placeholder="Unlimited" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="minCapital"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Minimum capital (blank = none)</FormLabel>
                      <FormControl>
                        <Input type="number" min={0} step="any" placeholder="None" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    ["autoCutoffEnabled", "Auto cutoff"],
                    ["trailingEnabled", "Trailing stop"],
                    ["isActive", "Active"],
                  ] as const
                ).map(([name, label]) => (
                  <FormField
                    key={name}
                    control={form.control}
                    name={name}
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-between border rounded-lg px-3 py-2">
                        <FormLabel className="text-sm text-gray-700 mb-0">{label}</FormLabel>
                        <FormControl>
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                ))}
              </div>

              {/* Filter configurations */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-semibold text-gray-700">Filter configurations</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      append({
                        filterId: "",
                        bucketIds: [],
                        orderSettingId: "",
                        timeInMinutes: 60,
                        exitFilterIds: [],
                      })
                    }
                  >
                    <Plus className="w-4 h-4 mr-1" /> Add config
                  </Button>
                </div>

                {fields.map((row, index) => (
                  <div key={row.id} className="border rounded-lg p-4 space-y-3 bg-gray-50/50">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase text-gray-500">
                        Config {index + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={fields.length === 1}
                        onClick={() => remove(index)}
                        aria-label="Remove config"
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <FormField
                        control={form.control}
                        name={`filterConfigs.${index}.filterId`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">Filter</FormLabel>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <FormControl>
                                <SelectTrigger className="h-9">
                                  <SelectValue placeholder="Select filter" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {filterItems.map((item) => (
                                  <SelectItem key={item.id} value={item.id}>
                                    {item.label}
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
                        name={`filterConfigs.${index}.orderSettingId`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">Order setting</FormLabel>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <FormControl>
                                <SelectTrigger className="h-9">
                                  <SelectValue placeholder="Select order setting" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {orderSettingItems.map((item) => (
                                  <SelectItem key={item.id} value={item.id}>
                                    {item.label}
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
                        name={`filterConfigs.${index}.timeInMinutes`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">Refresh every (minutes)</FormLabel>
                            <FormControl>
                              <Input type="number" min={5} max={2880} className="h-9" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="space-y-1">
                        <Label className="text-xs">Buckets</Label>
                        <FormField
                          control={form.control}
                          name={`filterConfigs.${index}.bucketIds`}
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <MultiSelectPopover
                                  items={bucketItems}
                                  value={field.value}
                                  onChange={field.onChange}
                                  placeholder="Select buckets"
                                  accent="violet"
                                  className="w-full justify-between h-9 text-xs bg-white border border-gray-200 hover:border-violet-300 rounded-md"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="space-y-1 md:col-span-2">
                        <Label className="text-xs">Exit filters (optional)</Label>
                        <FormField
                          control={form.control}
                          name={`filterConfigs.${index}.exitFilterIds`}
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <MultiSelectPopover
                                  items={filterItems}
                                  value={field.value}
                                  onChange={field.onChange}
                                  placeholder="Select exit filters"
                                  accent="green"
                                  className="w-full justify-between h-9 text-xs bg-white border border-gray-200 hover:border-green-300 rounded-md"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  </div>
                ))}
                {form.formState.errors.filterConfigs?.message && (
                  <p className="text-sm text-red-500">
                    {form.formState.errors.filterConfigs.message}
                  </p>
                )}
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setDialogOpen(false);
                    setEditing(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...
                    </>
                  ) : editing ? (
                    "Update"
                  ) : (
                    "Create"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {!strategies?.length && (
        <p className="text-sm text-muted-foreground flex items-center gap-2">
          <Activity className="w-4 h-4" /> Strategies created here become visible to users on the
          Copy Trading page.
        </p>
      )}
    </div>
  );
}

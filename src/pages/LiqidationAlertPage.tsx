import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Save,
  Trash2,
  Plus,
  X,
  AlertCircle,
  Loader2,
  TrendingUp,
  Settings,
  PowerOff,
  Activity,
  Clock,
  BarChart3,
  RefreshCw
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../components/ui/dialog";
import { toast } from "../hooks/useToast";
import { useAuth } from "../components/features/AuthContext";
import { tradingApi } from "../components/lib/queryClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Badge } from "../components/ui/badge";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Separator } from "../components/ui/separator";
import { Switch } from "../components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Button } from "../components/ui/button";
import { CustomModelAddStocks } from "../components/CustomAddStocksModal";
import { ApiResponse } from "../components/lib/utils";

// ========================= TYPES =========================

type StockInstrument = {
  security_id: number;
  symbol_name: string;
  underlying_symbol: string;
  instrument_type: string;
  instrument: string;
  exchange_segment: string;
  fno_true: boolean;
};

interface AlertRow {
  timeframe: string;
  lookback_candles: number;
}

interface AlertConfig {
  _id?: string;
  created_by: string;
  category: "crypto" | "stocks";
  symbols: string[] | StockInstrument[];
  rows: AlertRow[];
  is_active: boolean;
  updated_at: string;
  manager_running?: boolean;
}

interface AlertEvent {
  id: string;
  category: string;
  symbol: string;
  timeframe: string;
  lookback: number;
  volume: number;
  previous_max_volume: number;
  percentage_increase: number;
  candle_close_time: string;
  triggered_at: string;
}

// ========================= CONSTANTS =========================

const TIMEFRAMES = {
  crypto: ["5s", "15s", "30s", "1m", "3m", "5m", "15m", "30m", "1h", "4h"],
  stocks: ["5s", "15s", "30s", "1m", "3m", "5m", "15m", "30m", "1h", "4h", "1d"]
} as const;

const LOOKBACK_OPTIONS = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30];
const DEFAULT_ROW: AlertRow = { timeframe: "15m", lookback_candles: 9 };

// ========================= HOOKS =========================

const useLiquidationConfig = (category: "stocks"|"crypto", enabled: boolean) => {
  return useQuery<AlertConfig | null>({
    queryKey: ["liquidation-config", category],
    queryFn: async () => {
      try {
        const params = new URLSearchParams({ category });
        const res = await tradingApi<ApiResponse<AlertConfig>>(
          "GET",
          `api/liquidation-alerts/config?${params}`,
          category
        );
        return res.data;
      } catch (error: any) {
        if (error.message?.includes("404")) return null;
        throw error;
      }
    },
    enabled,
  });
};

const useLiquidationEvents = (
  category: "crypto"|"stocks",
  filterSymbol: string,
  filterTimeframe: string,
  filterHours: number,
  enabled: boolean
) => {
  return useQuery<{ events: AlertEvent[]; total: number }>({
    queryKey: ["liquidation-events", category, filterSymbol, filterTimeframe, filterHours],
    queryFn: async () => {
      const params = new URLSearchParams({
        hours: filterHours.toString(),
        limit: "100",
      });

      if (filterSymbol) params.append("symbol", filterSymbol);
      if (filterTimeframe) params.append("timeframe", filterTimeframe);

      const res = await tradingApi<ApiResponse<{ events: AlertEvent[]; total: number }>>(
        "GET",
        `api/liquidation-alerts/events?${params}`,
        category
      );
      return res.data;
    },
    enabled,
    refetchInterval: 30000,
  });
};

// ========================= MAIN COMPONENT =========================

export default function LiquidationAlertsPage() {
  const { currentTradingMode, user } = useAuth();
  const category = currentTradingMode as "crypto" | "stocks";
  const isCrypto = category === "crypto";
  const queryClient = useQueryClient();

  // State - Separated by category
  const [cryptoSymbols, setCryptoSymbols] = useState<string[]>([]);
  const [stockSymbols, setStockSymbols] = useState<StockInstrument[]>([]);
  const [tempCryptoSymbols, setTempCryptoSymbols] = useState<string[]>([]);
  const [symbolInput, setSymbolInput] = useState("");
  const [rows, setRows] = useState<AlertRow[]>([DEFAULT_ROW]);
  const [isActive, setIsActive] = useState(false);

  // UI State
  const [symbolModalOpen, setSymbolModalOpen] = useState(false);

  // Filter state
  const [filterSymbol, setFilterSymbol] = useState("");
  const [filterTimeframe, setFilterTimeframe] = useState("");
  const [filterHours, setFilterHours] = useState(24);

  // ==================== QUERIES ====================

  const { data: config } = useLiquidationConfig(category, !!category);
  const { data: eventsData, isLoading: isLoadingEvents, refetch: refetchEvents } = 
    useLiquidationEvents(category, filterSymbol, filterTimeframe, filterHours, !!category);

  // ==================== EFFECTS ====================

  // Load config into form
  useEffect(() => {
    if (config) {
      if (isCrypto) {
        setCryptoSymbols(config.symbols as string[]);
      } else {
        setStockSymbols(config.symbols as StockInstrument[]);
      }
      setRows(config.rows || [DEFAULT_ROW]);
      setIsActive(config.is_active || false);
    }
  }, [config, isCrypto]);

  // Reset modal state when opened
  useEffect(() => {
    if (symbolModalOpen) {
      setTempCryptoSymbols([]);
      setSymbolInput("");
    }
  }, [symbolModalOpen]);

  // ==================== MUTATIONS ====================

  const { mutate: saveConfig, isPending: isSaving } = useMutation({
    mutationFn: async () => {
      const payload = {
        symbols: isCrypto ? cryptoSymbols : stockSymbols,
        rows,
        is_active: isActive,
      };

      return tradingApi<ApiResponse<any>>(
        "POST",
        "api/liquidation-alerts/config",
        category,
        payload
      );
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["liquidation-config", category] });
      queryClient.invalidateQueries({ queryKey: ["liquidation-events", category] });
      toast({
        title: "Success",
        description: res.message || "Configuration saved successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const { mutate: toggleAlerts, isPending: isToggling } = useMutation({
    mutationFn: async (is_active: boolean) => {
      const params = new URLSearchParams({
        category,
        is_active: is_active.toString(),
      });

      return tradingApi<ApiResponse<any>>(
        "POST",
        `api/liquidation-alerts/toggle?${params}`,
        category
      );
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["liquidation-config", category] });
      toast({
        title: "Success",
        description: res.message,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const { mutate: deleteConfig, isPending: isDeleting } = useMutation({
    mutationFn: async () => {
      const params = new URLSearchParams({ category });
      return tradingApi<ApiResponse<any>>(
        "DELETE",
        `api/liquidation-alerts/config?${params}`,
        category
      );
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["liquidation-config", category] });
      toast({
        title: "Deleted",
        description: res.message,
      });

      if (isCrypto) {
        setCryptoSymbols([]);
      } else {
        setStockSymbols([]);
      }
      setRows([DEFAULT_ROW]);
      setIsActive(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // ==================== HANDLERS ====================

  // Crypto symbol handlers
  const handleAddCryptoSymbol = useCallback((input: string) => {
    if (!input.trim()) return;
    const normalized = input.trim().toUpperCase();
    setTempCryptoSymbols((prev) => 
      prev.includes(normalized) ? prev : [...prev, normalized]
    );
    setSymbolInput("");
  }, []);

  const handleRemoveCryptoSymbol = useCallback((symbol: string) => {
    setCryptoSymbols((prev) => prev.filter((s) => s !== symbol));
  }, []);

  const handleRemoveTempCryptoSymbol = useCallback((symbol: string) => {
    setTempCryptoSymbols((prev) => prev.filter((s) => s !== symbol));
  }, []);

  const handleSaveCryptoSymbols = useCallback(() => {
    setCryptoSymbols((prev) => {
      const newSymbols = tempCryptoSymbols.filter((s) => !prev.includes(s));
      return [...prev, ...newSymbols];
    });
    setTempCryptoSymbols([]);
    setSymbolModalOpen(false);
  }, [tempCryptoSymbols]);

  // Stock symbol handlers
  const handleAddStockSymbols = useCallback((stocks: StockInstrument[]) => {
    setStockSymbols((prev) => {
      const existingIds = new Set(prev.map((s) => s.security_id));
      const newStocks = stocks.filter((s) => !existingIds.has(s.security_id));
      return [...prev, ...newStocks];
    });
    setSymbolModalOpen(false);
  }, []);

  const handleRemoveStockSymbol = useCallback((stock: StockInstrument) => {
    setStockSymbols((prev) => 
      prev.filter((s) => s.security_id !== stock.security_id)
    );
  }, []);

  // Generic handlers
  const handleAddRow = useCallback(() => {
    setRows((prev) => [...prev, DEFAULT_ROW]);
  }, []);

  const handleRemoveRow = useCallback((index: number) => {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleRowChange = useCallback(
    (index: number, field: keyof AlertRow, value: any) => {
      setRows((prev) =>
        prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
      );
    },
    []
  );

  const handleSaveConfig = useCallback(() => {
    const symbolCount = isCrypto ? cryptoSymbols.length : stockSymbols.length;

    if (symbolCount === 0) {
      toast({
        title: "Validation Error",
        description: "Please add at least one symbol",
        variant: "destructive",
      });
      return;
    }

    if (rows.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please add at least one timeframe row",
        variant: "destructive",
      });
      return;
    }

    saveConfig();
  }, [isCrypto, cryptoSymbols.length, stockSymbols.length, rows.length, saveConfig]);

  const handleToggleActive = useCallback(
    (value: boolean) => {
      setIsActive(value);
      if (config) {
        toggleAlerts(value);
      }
    },
    [config, toggleAlerts]
  );

  const handleClearFilters = useCallback(() => {
    setFilterSymbol("");
    setFilterTimeframe("");
    setFilterHours(24);
  }, []);

  // ==================== COMPUTED ====================

  const currentSymbols = useMemo(
    () => (isCrypto ? cryptoSymbols : stockSymbols),
    [isCrypto, cryptoSymbols, stockSymbols]
  );

  const symbolCount = currentSymbols.length;
  const availableTimeframes = TIMEFRAMES[isCrypto ? "crypto" : "stocks"];

  // ==================== RENDER ====================

  if (user?.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Admin Access Required</AlertTitle>
              <AlertDescription>
                Only administrators can configure liquidation alerts.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="px-2 mx-auto py-8 space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-1 bg-red-600 rounded-full" />
            <div>
              <h1 className="text-3xl font-bold text-slate-900">
                {isCrypto ? "Crypto" : "Stocks"} Liquidation Alerts
              </h1>
              <p className="text-slate-600">
                Volume breakout detection for {category}
              </p>
            </div>
          </div>

          {config?.manager_running !== undefined && (
            <Badge
              variant={config.manager_running ? "default" : "secondary"}
              className={`text-sm px-4 py-2 ${
                config.manager_running
                  ? "bg-green-500 hover:bg-green-600"
                  : "bg-slate-300"
              }`}
            >
              {config.manager_running ? (
                <>
                  <Activity className="h-4 w-4 mr-2 animate-pulse" />
                  Active
                </>
              ) : (
                <>
                  <PowerOff className="h-4 w-4 mr-2" />
                  Inactive
                </>
              )}
            </Badge>
          )}
        </div>

        {/* Configuration Section */}
        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
          <CardHeader className="border-b bg-gradient-to-r from-red-50 to-orange-50">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Settings className="h-5 w-5 text-red-600" />
                  Alert Configuration
                </CardTitle>
                <CardDescription>
                  Configure symbols and timeframes for {category} alerts
                </CardDescription>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center space-x-3 h-10 px-3 border border-slate-300 rounded-lg bg-white">
                  <Switch
                    checked={isActive}
                    onCheckedChange={handleToggleActive}
                    disabled={isToggling}
                    id="alerts-active"
                  />
                  <Label
                    htmlFor="alerts-active"
                    className="text-sm font-medium cursor-pointer"
                  >
                    {isActive ? (
                      <span className="text-green-600 flex items-center gap-1">
                        <div className="h-2 w-2 rounded-full bg-green-600 animate-pulse" />
                        Enabled
                      </span>
                    ) : (
                      <span className="text-slate-500 flex items-center gap-1">
                        <div className="h-2 w-2 rounded-full bg-slate-400" />
                        Disabled
                      </span>
                    )}
                  </Label>
                </div>

                {config && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => deleteConfig()}
                    disabled={isDeleting}
                    className="hover:bg-red-50 hover:text-red-600"
                  >
                    {isDeleting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-6 space-y-6">
            {/* Symbols Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">
                  Monitored Symbols ({symbolCount})
                </Label>
                <Button
                  onClick={() => setSymbolModalOpen(true)}
                  size="sm"
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add Symbols
                </Button>
              </div>

              {symbolCount > 0 ? (
                <div className="flex flex-wrap gap-2 p-4 border-2 border-dashed rounded-xl bg-slate-50">
                  {currentSymbols.map((item, index) => {
                    const label = isCrypto
                      ? (item as string)
                      : (item as StockInstrument).underlying_symbol;

                    return (
                      <Badge
                        key={isCrypto ? (item as string) : (item as StockInstrument).security_id}
                        variant="secondary"
                        className="px-3 py-1.5 text-sm"
                      >
                        {label}
                        <button
                          onClick={() =>
                            isCrypto
                              ? handleRemoveCryptoSymbol(item as string)
                              : handleRemoveStockSymbol(item as StockInstrument)
                          }
                          className="ml-2 hover:text-destructive"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 border-2 border-dashed rounded-xl bg-slate-50">
                  <TrendingUp className="h-12 w-12 text-slate-400 mx-auto mb-2" />
                  <p className="text-slate-500">No symbols configured</p>
                </div>
              )}
            </div>

            <Separator />

            {/* Timeframe Rows Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">
                  Timeframe Configuration ({rows.length})
                </Label>
                <Button onClick={handleAddRow} size="sm" className="gap-2">
                  <Plus className="h-4 w-4" />
                  Add Row
                </Button>
              </div>

              <div className="space-y-3">
                {rows.map((row, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-4 border rounded-xl bg-white"
                  >
                    <div className="flex-1 grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label className="text-sm">Timeframe</Label>
                        <Select
                          value={row.timeframe}
                          onValueChange={(value) =>
                            handleRowChange(index, "timeframe", value)
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {availableTimeframes.map((tf) => (
                              <SelectItem key={tf} value={tf}>
                                {tf}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm">Lookback Candles</Label>
                        <Select
                          value={row.lookback_candles.toString()}
                          onValueChange={(value) =>
                            handleRowChange(
                              index,
                              "lookback_candles",
                              parseInt(value)
                            )
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {LOOKBACK_OPTIONS.map((num) => (
                              <SelectItem key={num} value={num.toString()}>
                                {num} candles
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveRow(index)}
                      disabled={rows.length === 1}
                      className="hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end pt-4 border-t">
              <Button
                onClick={handleSaveConfig}
                disabled={isSaving || symbolCount === 0}
                className="gap-2 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white"
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Configuration
              </Button>
            </div>
          </CardContent>
        </Card>

        <Separator className="my-8" />

        {/* Alerts Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-1 bg-orange-600 rounded-full" />
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Triggered Alerts
                </h2>
                <p className="text-slate-600">
                  Recent volume breakout detections
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => refetchEvents()}
              className="gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>

          {/* Filters */}
          <Card className="p-4 bg-slate-50">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label className="text-sm">Symbol</Label>
                <Input
                  placeholder="Filter by symbol"
                  value={filterSymbol}
                  onChange={(e) => setFilterSymbol(e.target.value.toUpperCase())}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-sm">Timeframe</Label>
                <Select
                  value={filterTimeframe}
                  onValueChange={setFilterTimeframe}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All timeframes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All timeframes</SelectItem>
                    {availableTimeframes.map((tf) => (
                      <SelectItem key={tf} value={tf}>
                        {tf}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-sm">Time Range</Label>
                <Select
                  value={filterHours.toString()}
                  onValueChange={(v) => setFilterHours(parseInt(v))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Last 1 hour</SelectItem>
                    <SelectItem value="6">Last 6 hours</SelectItem>
                    <SelectItem value="24">Last 24 hours</SelectItem>
                    <SelectItem value="72">Last 3 days</SelectItem>
                    <SelectItem value="168">Last 7 days</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-end">
                <Button
                  variant="outline"
                  onClick={handleClearFilters}
                  className="w-full"
                >
                  Clear Filters
                </Button>
              </div>
            </div>
          </Card>

          {/* Events Table */}
          <Card className="border-0 shadow-xl">
            <CardContent className="p-0">
              {isLoadingEvents ? (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
                </div>
              ) : eventsData?.events.length ? (
                <div className="rounded-xl overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50 hover:bg-slate-50">
                        <TableHead className="font-semibold">Symbol</TableHead>
                        <TableHead className="font-semibold">Timeframe</TableHead>
                        <TableHead className="font-semibold">Volume</TableHead>
                        <TableHead className="font-semibold">Previous Max</TableHead>
                        <TableHead className="font-semibold">Increase</TableHead>
                        <TableHead className="font-semibold">Time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {eventsData.events.map((event) => (
                        <TableRow key={event.id} className="hover:bg-slate-50">
                          <TableCell className="font-semibold">
                            {event.symbol}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{event.timeframe}</Badge>
                          </TableCell>
                          <TableCell>{event.volume.toLocaleString()}</TableCell>
                          <TableCell>
                            {event.previous_max_volume.toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge
                              className={
                                event.percentage_increase > 50
                                  ? "bg-red-500"
                                  : event.percentage_increase > 25
                                  ? "bg-orange-500"
                                  : "bg-green-500"
                              }
                            >
                              +{event.percentage_increase.toFixed(1)}%
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-slate-600">
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {new Date(event.triggered_at).toLocaleString()}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-12">
                  <BarChart3 className="h-12 w-12 text-slate-400 mx-auto mb-2" />
                  <p className="text-slate-500">No alerts triggered yet</p>
                  <p className="text-sm text-slate-400 mt-1">
                    Configure symbols and enable alerts to start monitoring
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Symbol Modal */}
      <Dialog open={symbolModalOpen} onOpenChange={setSymbolModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add {isCrypto ? "Crypto" : "Stock"} Symbols</DialogTitle>
            <DialogDescription>
              {isCrypto
                ? "Enter cryptocurrency symbols (e.g., BTCUSDT, ETHUSDT)"
                : "Select stocks to monitor for volume breakouts"}
            </DialogDescription>
          </DialogHeader>

          {isCrypto ? (
            <div className="space-y-4">
              <div className="flex gap-2">
                <Input
                  value={symbolInput}
                  onChange={(e) => setSymbolInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleAddCryptoSymbol(symbolInput);
                    }
                  }}
                  placeholder="Enter symbol (e.g., BTCUSDT)"
                  className="flex-1"
                />
                <Button
                  type="button"
                  onClick={() => handleAddCryptoSymbol(symbolInput)}
                  disabled={!symbolInput.trim()}
                >
                  Add
                </Button>
              </div>

              {tempCryptoSymbols.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Symbols to add:</Label>
                  <div className="flex flex-wrap gap-2 p-3 border rounded-lg bg-slate-50">
                    {tempCryptoSymbols.map((symbol) => (
                      <Badge key={symbol} variant="secondary" className="px-3 py-1.5">
                        {symbol}
                        <button
                          onClick={() => handleRemoveTempCryptoSymbol(symbol)}
                          className="ml-2 hover:text-red-500"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <DialogFooter className="mt-6">
                <Button
                  variant="outline"
                  onClick={() => setSymbolModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSaveCryptoSymbols}
                  disabled={tempCryptoSymbols.length === 0}
                >
                  Save Symbols ({tempCryptoSymbols.length})
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <CustomModelAddStocks
              onAddStocks={handleAddStockSymbols}
              onClose={() => setSymbolModalOpen(false)}
              show={symbolModalOpen}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
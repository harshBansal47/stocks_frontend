import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { RadioGroup, RadioGroupItem } from "../components/ui/radio-group";
import { apiRequest } from "../components/lib/queryClient";
import { Play, Check, X, AlertTriangle, Info } from "lucide-react";
import { Badge } from "../components/ui/badge";
import { useToast } from "../hooks/useToast";
import { useAuth } from "../components/features/AuthContext";
import { ApiResponse } from "../components/lib/utils";
import z from "zod";
import { Form, FormControl, FormField, FormItem } from "../components/ui/form";
import { Checkbox } from "../components/ui/checkbox";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Popover, PopoverContent, PopoverTrigger } from "../components/ui/popover";
import { Dialog, DialogContent, DialogTrigger } from "../components/ui/dialog";
import { ResultGrid } from "../components/ResultGrid";


interface Bucket {
    _id: string;
    name: string;
    pairs?: string[];
    stocks?: { underlying_symbol?: string }[];
    category: "stocks" | "crypto";
    userId: string;
    type: "user" | "common";
    updatedAt?: string;
}

export interface FilterResultStockSchema {
    symbol: string,
    filter_name: string,
    variables: Record<string, number>,
    passed: boolean,
    fno_active: boolean,
    security_id: number
}

interface ApplyFilterResponse {
    passed_stocks: FilterResultStockSchema[];
    failed_stocks: FilterResultStockSchema[];
}
const FilterApiSchema = z.object({
    id: z.string().optional(),
    function_code: z.string().min(1, "Code is required"),
    variables: z.array(z.string()),
    function_name: z.string().min(1, "Function name is required"),
    category: z.enum(["stocks", "crypto"]),
    isActive: z.boolean(),
});

export type FilterApiSchema = z.infer<typeof FilterApiSchema>;


// Define form schema
const formSchema = z.object({
    filters: z.array(z.string()).min(1, "Please select at least one filter."),
    buckets: z.array(z.string()).min(1, "Please select at least one bucket."),
    testMode: z.enum(["live", "backtest"]),
    backtestDateTime: z.string().optional(),
});

type ManualTestFormSchema = z.infer<typeof formSchema>;


export default function ManualTesting() {
    const form = useForm({
        resolver: zodResolver(formSchema),
        defaultValues: {
            filters: [] as string[],
            buckets: [],
            testMode: "live",
            backtestDateTime: "",
        },
    })
    const testMode = form.watch("testMode");
    const { user, currentTradingMode } = useAuth();
    const { toast } = useToast();
    const [passedStocks, setPassedStocks] = useState<FilterResultStockSchema[]>([])
    const [failedStocks, setFailedStocks] = useState<FilterResultStockSchema[]>([])
    const allTestResults = [...passedStocks, ...failedStocks];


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

    const runTestMutation = useMutation({
        mutationFn: (data: ManualTestFormSchema) =>
            apiRequest<ApiResponse<ApplyFilterResponse>>(
                "POST",
                "api/apply-filters",
                {
                    filterIds: data.filters,
                    bucketIds: data.buckets,
                    testMode: data.testMode,
                    backtestDateTime: data.testMode === "backtest" ? data.backtestDateTime : undefined,
                    userId: user?.userId,
                },
                undefined, // params
                currentTradingMode === "crypto" ? "crypto" : "stocks"
            ),

        onSuccess: (response) => {
            setPassedStocks(response.data.passed_stocks);
            setFailedStocks(response.data.failed_stocks);
            toast({ title: "Success", description: "Filter test completed!" });
        },

        onError: () => {
            toast({
                title: "Error",
                description: "Failed to run filter test",
                variant: "destructive",
            });
        },
    });

    const getConfidenceColor = (confidence: string) => {
        switch (confidence) {
            case "high": return "text-success";
            case "medium": return "text-warning";
            case "low": return "text-warning";
            case "very_low": return "text-error";
            default: return "text-gray-500";
        }
    };

    const getReturnColor = (expectedReturn: string) => {
        const value = parseFloat(expectedReturn);
        if (value > 0) return "text-success";
        if (value < 0) return "text-error";
        return "text-gray-500";
    };

    if (filterLoading || bucketsLoading) {
        return (
            <div className="space-y-6">
                <div className="animate-pulse">
                    <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
                    <div className="h-64 bg-gray-200 rounded"></div>
                </div>
            </div>
        );
    }
    const onSubmit = (data: ManualTestFormSchema) => {
        runTestMutation.mutate(data);
    }


    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 mb-4 pb-6">
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-between mb-6">
                            <Button
                                type="submit"
                                disabled={runTestMutation.isPending}
                            >
                                <Play className="w-4 h-4 mr-2" />
                                {runTestMutation.isPending ? "Running Test..." : "Run Test"}
                            </Button>
                        </div>

                        {/* Test Configuration */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                            <div>
                                <Label className="block text-sm font-medium text-gray-700 mb-2">Select Filter</Label>



                                <FormField
                                    control={form.control}
                                    name="filters"
                                    render={({ field }) => (
                                        <FormItem>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button
                                                        variant="outline"
                                                        role="combobox"
                                                        className="w-full justify-between"
                                                    >
                                                        {field.value.length > 0
                                                            ? `Selected (${field.value.length})`
                                                            : "Select Filters"}
                                                        <Check className="ml-2 h-4 w-4 opacity-50" />
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-full p-2 max-h-60 overflow-y-auto">
                                                    {filters?.slice().sort((a, b) => a.function_name.localeCompare(b.function_name)).map((filter) => {
                                                        if (!filter.id) return null;
                                                        const isChecked = field.value.includes(filter.id);
                                                        return (
                                                            <div
                                                                key={filter.id}
                                                                className="flex items-center space-x-2 p-2 rounded-md hover:bg-muted cursor-pointer"
                                                                onClick={() => {
                                                                    const newValue = isChecked
                                                                        ? field.value.filter((v) => v !== filter.id)
                                                                        : [...field.value, filter.id];
                                                                    field.onChange(newValue);
                                                                }}
                                                            >
                                                                <Checkbox checked={isChecked} onCheckedChange={() => { }} />
                                                                <span>{filter.function_name}</span>
                                                            </div>
                                                        );
                                                    })}
                                                </PopoverContent>
                                            </Popover>
                                        </FormItem>
                                    )}
                                />
                                {form.formState.errors.filters && (
                                    <p className="text-sm text-red-500 mt-1">
                                        {form.formState.errors.filters.message}
                                    </p>
                                )}

                            </div>
                            <div>
                                <Label className="block text-sm font-medium text-gray-700 mb-2">Select Bucket</Label>
                                <FormField
                                    control={form.control}
                                    name="buckets"
                                    render={({ field }) => (
                                        <FormItem>

                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button
                                                        variant="outline"
                                                        role="combobox"
                                                        className="w-full justify-between"
                                                    >
                                                        {field.value.length > 0
                                                            ? `Selected (${field.value.length})`
                                                            : "Select Buckets"}
                                                        <Check className="ml-2 h-4 w-4 opacity-50" />
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-full p-2 max-h-60 overflow-y-auto">
                                                    {buckets?.slice().sort((a, b) => a.name.localeCompare(b.name)).map((bucket) => {
                                                        const isChecked = field.value.includes(bucket._id);
                                                        return (
                                                            <div
                                                                key={bucket._id}
                                                                className="flex items-center space-x-2 p-2 rounded-md hover:bg-muted cursor-pointer"
                                                                onClick={() => {
                                                                    const newValue = isChecked
                                                                        ? field.value.filter((v) => v !== bucket._id)
                                                                        : [...field.value, bucket._id];
                                                                    field.onChange(newValue);
                                                                }}
                                                            >
                                                                <Checkbox checked={isChecked} onCheckedChange={() => { }} />
                                                                <span>{bucket.name}</span>
                                                            </div>
                                                        );
                                                    })}
                                                </PopoverContent>
                                            </Popover>
                                        </FormItem>
                                    )}
                                />
                                {form.formState.errors.buckets && (
                                    <p className="text-sm text-red-500 mt-1">
                                        {form.formState.errors.buckets.message}
                                    </p>
                                )}

                            </div>
                        </div>

                        {/* Test Mode Selection */}
                        <div className="mb-6">
                            <Label className="text-sm font-medium text-gray-700 mb-3 block">Test Mode</Label>
                            <FormField
                                control={form.control}
                                name="testMode"
                                render={({ field }) => (
                                    <RadioGroup
                                        onValueChange={field.onChange}
                                        value={field.value}
                                        className="grid grid-cols-2 gap-4"
                                    >
                                        <div className="flex items-center space-x-2">
                                            <RadioGroupItem value="live" id="live" />
                                            <Label htmlFor="live">Live Test</Label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <RadioGroupItem value="backtest" id="backtest" />
                                            <Label htmlFor="backtest">Backtest</Label>
                                        </div>
                                    </RadioGroup>
                                )}
                            />
                        </div>

                        {/* Dynamic Configuration Based on Test Mode */}
                        <div className="mb-6">
                            {testMode === "backtest" && (
                                <FormField
                                    control={form.control}
                                    name="backtestDateTime"
                                    render={({ field }) => (
                                        <FormItem>
                                            <Label htmlFor="datetime" className="block text-sm font-medium text-gray-700 mb-2">
                                                Backtest Date & Time
                                            </Label>
                                            <FormControl>
                                                <Input
                                                    id="datetime"
                                                    type="datetime-local"
                                                    {...field}
                                                    className="w-full md:w-64"
                                                />
                                            </FormControl>
                                        </FormItem>
                                    )}
                                />
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Results Display */}
                {allTestResults.length > 0 && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Verified Results */}
                        <Card>
                            <CardContent className="pt-6">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4">Verified Results</h3>
                                <ResultGrid results={passedStocks} isPassed={true} />
                            </CardContent>
                        </Card>
                        {/* Non-Verified Results */}
                        <Card>
                            <CardContent className="pt-6">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4">Non-Verified Results</h3>
                                <ResultGrid results={failedStocks} isPassed={false} />
                            </CardContent>
                        </Card>

                    </div>
                )}

                {/* Test Summary */}


                {allTestResults.length > 0 && (
                    <Card>
                        <CardContent className="pt-6">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">Test Summary</h3>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div className="text-center">
                                    <p className="text-2xl font-bold text-gray-900">{allTestResults.length}</p>
                                    <p className="text-sm text-gray-600">Total Pairs Tested</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-2xl font-bold text-success">{passedStocks.length}</p>
                                    <p className="text-sm text-gray-600">Passed</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-2xl font-bold text-warning">{failedStocks.length}</p>
                                    <p className="text-sm text-gray-600">Not Passed</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-2xl font-bold text-primary">
                                        {Math.round((passedStocks.length / allTestResults.length) * 100)}%
                                    </p>
                                    <p className="text-sm text-gray-600">Success Rate</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )}

            </form>
        </Form>
    );
}
import { useState } from "react";
import { useQuery, useMutation, useQueryClient, } from "@tanstack/react-query";
import { Button, } from "../components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, } from "../components/ui/form";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { useToast } from "../hooks/useToast";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest } from "../components/lib/queryClient";
import { ApiResponse } from "@/components/lib/utils";

const credentialSchema = z.object({
    clientId: z.string().min(1, "Client ID is required"),
    accessToken: z.string().min(1, "Access Token is required"),
});
export interface ServiceStatusResponse {
    tick_service: "running" | "stopped" | "not_initialized";
    historical_service: "running" | "stopped" | "not_initialized";
    binance_data_service: "running" | "stopped" | "not_initialized";
    binance_stream: "running" | "stopped" | "not_initialized";
    market_feed: "connected" | "disconnected" | "running" | "stopped";
    next_historical_run: string;
    next_binance_run: string;
}


type CredentialFormData = z.infer<typeof credentialSchema>;


const SERVICES = [
    { key: "binance_stream", label: "Binance Seconds Tick Service", hasCredentials: false },
    { key: "tick_service", label: "Dhan Seconds Tick Service", hasCredentials: true },
    { key: "binance_data_service", label: "Crypto Minute Tick Service", hasCredentials: false },
    { key: "historical_service", label: "Stocks Minute Tick Service", hasCredentials: false },
    { key: "binance-hist-store", label: "Binance Historical Data Store Service", hasCredentials: false },
];

export default function ServicesManagement() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingService, setEditingService] = useState<string | null>(null);

    const form = useForm<CredentialFormData>({
        resolver: zodResolver(credentialSchema),
        defaultValues: {
            clientId: "",
            accessToken: "",
        },
    });


    const { data: statuses, isLoading: loading, isPending: pending } = useQuery({
        queryKey: ["status"],
        queryFn: async () => {
            const isLocalhost =
                window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";

            const res = await apiRequest<ServiceStatusResponse>(
                "GET",
                "status",
                undefined,
                undefined,
                "tick",
            );
            return res;
        },
    });

    const endpointMap: Record<string, { start: string; stop?: string }> = {
        tick_service: { start: "/control/start", stop: "/control/stop" },
        binance_stream: { start: "/binance/stream/start", stop: "/binance/stream/stop" },
        binance_data_service: { start: "/binance/fetch-klines" }, // only trigger
        historical_service: { start: "/historical/run-now" },      // only trigger
        "binance-hist-store": { start: "binance/update-coinpairs" }, // only trigger
    };


    const toggleMutation = useMutation({
        mutationFn: async ({
            serviceKey,
            action,
        }: {
            serviceKey: string;
            action: "start" | "stop";
        }) => {
            const endpoint = endpointMap[serviceKey]?.[action];
            if (!endpoint) throw new Error("Invalid service action or unsupported operation");

            const isLocalhost =
                window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";

            // Use reverse proxy path on prod, else port 8000 in dev
            if (isLocalhost) {
                await apiRequest("POST", endpoint, undefined, undefined, undefined, 8000);
            } else {
                const tickPath = `tick/${endpoint}`.replace(/^\/+/, ""); // ensures no double slash
                await apiRequest("POST", tickPath);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["status"] });
        },
        onError: () => {
            toast({
                title: "Error",
                description: "Failed to update service",
                variant: "destructive",
            });
        },
    });

    const credentialsMutation = useMutation({
        mutationFn: async ({ serviceKey, values }: { serviceKey: string; values: CredentialFormData }) => {
            await apiRequest("POST", `api/services/${serviceKey}/credentials`, values);
        },
        onSuccess: () => {
            toast({ title: "Success", description: "Credentials updated successfully" });
            setDialogOpen(false);
            form.reset();
        },
        onError: () => {
            toast({ title: "Error", description: "Failed to update credentials", variant: "destructive" });
        },
    });

    const {
        data: dhan_api_test_result,
        isLoading,
        error,
        refetch,
        isFetching,
    } = useQuery({
        queryKey: ['dhan_api_test'],
        queryFn: async () => {
            const response = await apiRequest<ApiResponse<any>>(
                "GET",
                `api/test_dhan_data_api`,
                undefined,
                undefined,
                "stocks",
                undefined
            );
            return response;
        },
        enabled: false,  // <-- now separated correctly
    })

    const handleSubmit = (data: CredentialFormData) => {
        if (!editingService) return;
        credentialsMutation.mutate({ serviceKey: editingService, values: data });
    };

    return (
        <div className="space-y-6">

            <h1 className="text-lg font-semibold mb-4">Backend Services Management</h1>
            <div className="flex gap-4 mb-4">
                <Button
                    onClick={async () => {
                        try {
                            await Promise.all([
                                apiRequest("POST", "/control/start"),                      // Dhan tick service
                                apiRequest("POST", "/binance/stream/start"),               // Binance seconds stream
                                apiRequest("POST", "/binance/fetch-klines"),               // Binance minute data
                                apiRequest("POST", "/binance/update-coinpairs"),           // Historical store updater
                                apiRequest("POST", "/historical/run-now"),                 // Stocks minute stream
                            ]);
                            toast({ title: "Success", description: "All services started." });
                            queryClient.invalidateQueries({ queryKey: ["status"] });
                        } catch (err) {
                            toast({ title: "Error", description: "Failed to start all services", variant: "destructive" });
                        }
                    }}
                    variant="default"
                >
                    Start All Services
                </Button>

                <Button
                    onClick={async () => {
                        try {
                            await Promise.all([
                                apiRequest("POST", "/control/stop"),                       // Dhan tick service
                                apiRequest("POST", "/binance/stream/stop"),                // Binance stream
                            ]);
                            toast({ title: "Success", description: "All services stopped." });
                            queryClient.invalidateQueries({ queryKey: ["status"] });
                        } catch (err) {
                            toast({ title: "Error", description: "Failed to stop all services", variant: "destructive" });
                        }
                    }}
                    variant="destructive"
                >
                    Stop All Services
                </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {SERVICES.map((service) => {
                    const running = statuses?.[service.key as keyof ServiceStatusResponse] === "running";
                    console.log(statuses)
                    return (
                        <div key={service.key} className="border rounded-xl p-4 flex flex-col gap-2">
                            <div className="flex justify-between items-center">
                                <div className="font-medium">{service.label}</div>
                                <Badge variant={running ? "default" : "secondary"}>{running ? "Running" : "Stopped"}</Badge>
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    onClick={() => toggleMutation.mutate({ serviceKey: service.key, action: running ? "stop" : "start" })}
                                    disabled={toggleMutation.isPending}
                                >
                                    {running ? "Stop" : "Start"}
                                </Button>
                                {service.hasCredentials && (
                                    <Dialog open={dialogOpen && editingService === service.key} onOpenChange={setDialogOpen}>
                                        <DialogTrigger asChild>
                                            <Button
                                                variant="secondary"
                                                onClick={() => {
                                                    setEditingService(service.key);
                                                    setDialogOpen(true);
                                                }}
                                            >
                                                Credentials
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent>
                                            <DialogHeader>
                                                <DialogTitle>Update Credentials for {service.label}</DialogTitle>
                                            </DialogHeader>
                                            <Form {...form}>
                                                <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                                                    <FormField
                                                        control={form.control}
                                                        name="clientId"
                                                        render={({ field }) => (
                                                            <FormItem>
                                                                <FormLabel>Client ID</FormLabel>
                                                                <FormControl>
                                                                    <Input placeholder="Enter Client ID" {...field} />
                                                                </FormControl>
                                                                <FormMessage />
                                                            </FormItem>
                                                        )}
                                                    />
                                                    <FormField
                                                        control={form.control}
                                                        name="accessToken"
                                                        render={({ field }) => (
                                                            <FormItem>
                                                                <FormLabel>Access Token</FormLabel>
                                                                <FormControl>
                                                                    <Input placeholder="Enter Access Token" {...field} />
                                                                </FormControl>
                                                                <FormMessage />
                                                            </FormItem>
                                                        )}
                                                    />
                                                    <div className="flex justify-end gap-2">
                                                        <Button variant="outline" type="button" onClick={() => setDialogOpen(false)}>
                                                            Cancel
                                                        </Button>
                                                        <Button type="submit" disabled={credentialsMutation.isPending}>
                                                            Save
                                                        </Button>
                                                    </div>
                                                </form>
                                            </Form>
                                        </DialogContent>
                                    </Dialog>
                                )}
                            </div>
                        </div>
                    );
                })}
                <div className="border rounded-xl p-4 flex flex-col gap-2">
                    <div className="flex justify-between items-center">
                        <div className="font-medium">Test Dhan Data Api</div>

                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                onClick={() => refetch()}
                                disabled={isFetching}
                            >
                                {isFetching ? "Testing..." : "Test"}
                            </Button>

                            {error && (
                                <h3 className="text-red-500 text-sm">
                                    {(error as Error).message}
                                </h3>
                            )}

                            {dhan_api_test_result?.message && (
                                <h3 className={dhan_api_test_result.status=="error"?"text-red-600":"text-green-600"} >
                                    {dhan_api_test_result.message}
                                </h3>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
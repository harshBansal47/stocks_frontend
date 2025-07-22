import { QueryClient, QueryFunction } from "@tanstack/react-query";
import axios, { AxiosRequestConfig, AxiosResponse } from "axios";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest<T>(
  method: AxiosRequestConfig["method"],
  endpoint: string,
  data?: unknown,
  params?: Record<string, any>,
  backend_mode?: "stocks" | "crypto" | "tick",
  port?: number
): Promise<T> {
  const isLocalhost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  let baseUrl: string;

  if (isLocalhost) {
    const apiPort =
      port ??
      (backend_mode === "crypto"
        ? 8001
        : backend_mode === "tick"
        ? 8000
        : 5000);
    baseUrl = `http://localhost:${apiPort}/`;
  } else {
    // Use prefix only for 'crypto' and 'tick'; no prefix for 'stocks'
    const prefix =
      backend_mode === "crypto"
        ? "crypto"
        : backend_mode === "tick"
        ? "tick"
        : "";
    baseUrl = `https://waliachandan.com/${prefix ? `${prefix}/` : ""}`;
  }

  const url = new URL(endpoint, baseUrl).toString();
  const token = localStorage.getItem("token");

  try {
    const response: AxiosResponse<T> = await axios({
      method,
      url,
      data,
      params,
      headers: {
        "Content-Type": "application/json",
        Authorization: token ? `Bearer ${token}` : undefined,
      },
    });
    return response.data;
  } catch (error: any) {
    if (error.response) {
      throw new Error(error.response.data?.message || "Request failed");
    }
    throw error;
  }
}
type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
    async ({ queryKey }) => {
      const res = await fetch(queryKey[0] as string, {
        credentials: "include",
      });

      if (unauthorizedBehavior === "returnNull" && res.status === 401) {
        return null;
      }

      await throwIfResNotOk(res);
      return await res.json();
    };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});

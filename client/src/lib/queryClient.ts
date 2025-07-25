import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  // Ensure absolute URL for external access
  const fullUrl = url.startsWith('http') ? url : `${window.location.origin}${url}`;
  
  const res = await fetch(fullUrl, {
    method,
    headers: {
      ...(data ? { "Content-Type": "application/json" } : {}),
      // Add cache control for external access
      "Cache-Control": "no-cache",
    },
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
    // Add timeout for external requests
    signal: AbortSignal.timeout(30000), // 30 second timeout
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    // Ensure absolute URL for external access
    const url = queryKey[0] as string;
    const fullUrl = url.startsWith('http') ? url : `${window.location.origin}${url}`;
    
    const res = await fetch(fullUrl, {
      credentials: "include",
      headers: {
        "Cache-Control": "no-cache",
      },
      // Add timeout for external requests
      signal: AbortSignal.timeout(30000), // 30 second timeout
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

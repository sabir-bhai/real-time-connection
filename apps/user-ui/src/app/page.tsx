// ProductsWithCreateUI.tsx
"use client";
import React, { useState } from "react";
import axios from "axios";
import {
  useQuery,
  useQueryClient,
  QueryFunctionContext,
} from "@tanstack/react-query";
import { useProductWebSocket } from "@/hooks/useSocket";

const API_BASE = "http://localhost:8080/product";

type Product = {
  id: string;
  name: string;
  sku: string | null;
  price: number; // cents (e.g. 219999)
  category: string;
  stock: number;
  description?: string;
  tags: string[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};

type ProductListResponse = {
  data: Product[];
  pagination: Pagination;
};

// Query function with proper typing
async function fetchProducts(
  context: QueryFunctionContext
): Promise<ProductListResponse> {
  const [_key, params] = context.queryKey as [
    string,
    { page?: number; limit?: number }
  ];
  const url = `${API_BASE}`;
  const res = await axios.get<ProductListResponse>(url);
  return res.data;
}

export default function ProductsWithCreateUI() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState<number>(1);
  const limit = 9; // items per page

  // Initialize WebSocket connection for real-time updates
  const { isConnected: wsConnected } = useProductWebSocket();

  const {
    data: productResponse,
    isLoading,
    isError,
    error,
    isFetching,
  } = useQuery({
    queryKey: ["products", { page, limit }] as const,
    queryFn: fetchProducts,
    staleTime: 1000 * 60 * 1, // 1 minute
  });

  const products = productResponse?.data ?? [];
  const pagination = productResponse?.pagination;

  return (
    <div className="max-w-6xl mx-auto p-6">
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-semibold">Products</h1>
          {/* WebSocket connection status indicator */}
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${
                wsConnected ? "bg-green-500" : "bg-red-500"
              }`}
            />
            <span className="text-xs text-gray-500">
              {wsConnected ? "Live" : "Offline"}
            </span>
          </div>
        </div>
        <div className="text-sm text-gray-500">
          {isFetching ? "Refreshing..." : ""}
        </div>
      </header>

      <div className="mb-4">
        <div className="rounded-2xl bg-white shadow p-4">
          {isLoading ? (
            <div className="py-8 text-center text-gray-500">
              Loading products...
            </div>
          ) : isError ? (
            <div className="py-8 text-center text-red-500">
              Error: {error?.message}
            </div>
          ) : (
            <>
              {products.length === 0 ? (
                <div className="py-8 text-center text-gray-500">
                  No products found.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {products.map((p) => (
                    <article
                      key={p.id}
                      className="border rounded-xl p-4 flex gap-4 items-start hover:shadow-md transition"
                    >
                      <div className="w-24 h-24 bg-gray-100 rounded-lg flex items-center justify-center text-sm text-gray-500">
                        IMG
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold">{p.name}</h3>
                          <div className="text-sm text-gray-500">
                            SKU: {p.sku ?? "—"}
                          </div>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          {p.description}
                        </p>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="text-lg font-medium">
                            ₹{(p.price / 100).toFixed(2)}
                          </div>
                          <div className="text-sm text-gray-500">
                            Stock: {p.stock}
                          </div>
                        </div>

                        <div className="mt-2 flex gap-2">
                          <button className="px-3 py-1 rounded-full border text-sm hover:bg-gray-50">
                            View
                          </button>
                          <button className="px-3 py-1 rounded-full border text-sm hover:bg-gray-50">
                            Edit
                          </button>
                          <button className="px-3 py-1 rounded-full border text-sm hover:bg-gray-50">
                            Publish
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {/* pagination controls */}
              <div className="mt-6 flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Page {pagination?.page ?? page} of{" "}
                  {pagination?.totalPages ?? "—"}
                  {pagination?.total && (
                    <span className="ml-2">
                      ({pagination.total} total items)
                    </span>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const next = Math.max(1, page - 1);
                      setPage(next);
                      // optionally prefetch previous page
                      queryClient.prefetchQuery({
                        queryKey: ["products", { page: next, limit }],
                        queryFn: fetchProducts,
                      });
                    }}
                    disabled={(pagination && !pagination.hasPrev) || page === 1}
                    className="px-3 py-1 rounded border text-sm disabled:opacity-50 hover:bg-gray-50 disabled:hover:bg-transparent"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => {
                      const next = page + 1;
                      setPage(next);
                      // optionally prefetch next page
                      queryClient.prefetchQuery({
                        queryKey: ["products", { page: next, limit }],
                        queryFn: fetchProducts,
                      });
                    }}
                    disabled={pagination ? !pagination.hasNext : false}
                    className="px-3 py-1 rounded border text-sm disabled:opacity-50 hover:bg-gray-50 disabled:hover:bg-transparent"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

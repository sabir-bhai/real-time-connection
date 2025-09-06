"use client";
import React from "react";
import { useForm } from "react-hook-form";
import axios, { AxiosError } from "axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type FormValues = {
  name: string;
  sku?: string;
  price: number;
  category?: string;
  stock: number;
  description?: string;
  tags?: string; // comma separated
  published?: boolean;
};

export default function Index() {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<FormValues>({
    defaultValues: {
      name: "",
      sku: "",
      price: 0,
      category: "",
      stock: 0,
      description: "",
      tags: "",
      published: false,
    },
  });

  // Provide generics: <TData, TError, TVariables>
  const createProduct = useMutation<
    any, // TData - adjust to your product response type
    AxiosError, // TError
    Partial<FormValues> // TVariables (what you pass to mutate)
  >({
    mutationFn: async (payload: Partial<FormValues>) => {
      const res = await axios.post("/api/product", payload);
      return res.data;
    },
    onSuccess: (data) => {
      // invalidate queries using object form to satisfy types
      queryClient.invalidateQueries({ queryKey: ["products"] });
      alert("Product created successfully");
      reset();
    },
    onError: (err) => {
      console.error(err);
      alert(
        (err as AxiosError)?.response?.data ||
          err.message ||
          "Failed to create product"
      );
    },
  });

  const onSubmit = (values: FormValues) => {
    const payload: Partial<FormValues> = {
      name: values.name,
      sku: values.sku || undefined,
      price: Number(values.price),
      category: values.category || undefined,
      stock: Number(values.stock),
      description: values.description || undefined,
      tags: values.tags
        ? values.tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
            .join(",")
        : "",
      published: Boolean(values.published),
    };

    createProduct.mutate(payload);
  };

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-4">Create product (no image)</h1>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6 bg-white p-6 rounded-2xl shadow"
      >
        <div>
          <label className="block text-sm font-medium">Name</label>
          <input
            {...register("name", { required: "Name is required" })}
            className={`mt-1 block w-full rounded-md border px-3 py-2 focus:outline-none ${
              errors.name ? "border-red-500" : "border-gray-200"
            }`}
            placeholder="Product name"
          />
          {errors.name && (
            <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium">SKU (optional)</label>
            <input
              {...register("sku")}
              className="mt-1 block w-full rounded-md border border-gray-200 px-3 py-2 focus:outline-none"
              placeholder="ABC-123"
            />
          </div>

          <div>
            <label className="block text-sm font-medium">Category</label>
            <input
              {...register("category")}
              className="mt-1 block w-full rounded-md border border-gray-200 px-3 py-2 focus:outline-none"
              placeholder="e.g. Electronics"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium">Price (INR)</label>
            <input
              {...register("price", {
                required: "Price is required",
                valueAsNumber: true,
                min: { value: 0, message: "Price must be >= 0" },
              })}
              type="number"
              step="0.01"
              className={`mt-1 block w-full rounded-md border px-3 py-2 focus:outline-none ${
                errors.price ? "border-red-500" : "border-gray-200"
              }`}
              placeholder="0.00"
            />
            {errors.price && (
              <p className="text-red-500 text-sm mt-1">
                {errors.price.message as any}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium">Stock</label>
            <input
              {...register("stock", {
                required: "Stock is required",
                valueAsNumber: true,
                min: { value: 0, message: "Stock must be >= 0" },
              })}
              type="number"
              className={`mt-1 block w-full rounded-md border px-3 py-2 focus:outline-none ${
                errors.stock ? "border-red-500" : "border-gray-200"
              }`}
              placeholder="0"
            />
            {errors.stock && (
              <p className="text-red-500 text-sm mt-1">
                {errors.stock.message as any}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium">Description</label>
          <textarea
            {...register("description")}
            className="mt-1 block w-full rounded-md border border-gray-200 px-3 py-2 focus:outline-none"
            rows={4}
            placeholder="Short description or highlights"
          />
        </div>

        <div>
          <label className="block text-sm font-medium">
            Tags (comma separated)
          </label>
          <input
            {...register("tags")}
            className="mt-1 block w-full rounded-md border border-gray-200 px-3 py-2 focus:outline-none"
            placeholder="e.g. popular,summer,sale"
          />
        </div>

        <div className="flex items-center justify-between">
          <label className="flex items-center space-x-2">
            <input type="checkbox" {...register("published")} />
            <span className="text-sm">Published</span>
          </label>

          <div className="text-right text-xs text-gray-500">
            Images: handled separately in the media manager.
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-indigo-600 text-white font-medium disabled:opacity-60"
            disabled={isSubmitting || createProduct.isPending}
          >
            {createProduct.isPending || isSubmitting
              ? "Creating..."
              : "Create product"}
          </button>

          <button
            type="button"
            onClick={() => reset()}
            className="px-4 py-2 rounded-md border"
            disabled={isSubmitting || createProduct.isPending}
          >
            Reset
          </button>
        </div>

        {createProduct.isError && (
          <p className="text-red-500 text-sm">
            {(createProduct.error as any)?.message ||
              "Failed to create product"}
          </p>
        )}
      </form>
    </div>
  );
}

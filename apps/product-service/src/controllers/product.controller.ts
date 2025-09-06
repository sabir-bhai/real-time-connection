import { Request, Response } from "express";
import { prisma } from "../../../../packages/libs/prisma";
import { Prisma } from "@prisma/client";
import { CreateProductSchema } from "../schemas/product.schema";
import { productEventEmitter, EVENTS } from "../utils/eventEmitter";

export const createProduct = async (req: Request, res: Response) => {
  try {
    // Parse + validate with Zod
    const payload = CreateProductSchema.parse(req.body);

    // Price: convert to number then to paise (integer)
    const priceNumber = Number(payload.price ?? 0);
    if (isNaN(priceNumber) || priceNumber < 0) {
      return res.status(400).json({ error: "Invalid price" });
    }
    const pricePaise = Math.round(priceNumber * 100);

    // Stock
    const stockNumber = Number(payload.stock ?? 0);
    if (isNaN(stockNumber) || stockNumber < 0) {
      return res.status(400).json({ error: "Invalid stock" });
    }

    let tagsArray: string[] = [];
    if (Array.isArray((payload as any).tags)) {
      tagsArray = (payload as any).tags
        .map((t: any) => String(t).trim())
        .filter(Boolean);
    } else if (typeof (payload as any).tags === "string") {
      tagsArray = (payload as any).tags
        .split(",")
        .map((t: string) => t.trim())
        .filter(Boolean);
    }

    // Create product (no media/images)
    const created = await prisma.product.create({
      data: {
        name: payload.name.trim(),
        sku: payload.sku?.trim() || undefined,
        price: pricePaise,
        stock: stockNumber,
        category: payload.category?.trim() || undefined,
        description: payload.description?.trim() || undefined,
        tags: tagsArray,
        published: Boolean(payload.published ?? false),
      },
    });

    // Prepare response product for client (convert price back to rupees)
    const productForClient = {
      ...created,
      price: +(created.price / 100).toFixed(2), // number, e.g., 199.5
    };

    // 🚀 Emit product created event for real-time updates
    productEventEmitter.emit(EVENTS.PRODUCT_CREATED, productForClient);

    return res.status(201).json({
      message: "Product created successfully",
      product: productForClient,
    });
  } catch (error: any) {
    // Zod validation error (zod sets error.issues)
    if (error?.issues && Array.isArray(error.issues)) {
      return res.status(400).json({
        error: "Validation failed",
        details: error.issues.map((i: any) => ({
          path: Array.isArray(i.path) ? i.path.join(".") : String(i.path),
          message: i.message,
        })),
      });
    }

    // Prisma unique constraint (P2002)
    if (error?.code === "P2002") {
      return res.status(409).json({
        error: "Product with this information already exists",
        field: error.meta?.target,
      });
    }

    console.error("Create product error:", error);
    return res.status(500).json({
      error: "Failed to create product",
      details: error?.message ?? "Unknown error",
    });
  }
};

export const fetchAllProduct = async (req: Request, res: Response) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build search filters using your existing function
    const searchFilters = buildProductSearch(req.query);

    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where: searchFilters,
        skip,
        take: limit,
      }),
      prisma.product.count({ where: searchFilters }),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));

    res.json({
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    });
  } catch (err: any) {
    console.error("fetchAllProduct error:", err);
    res
      .status(500)
      .json({ error: "Failed to fetch products", details: err.message });
  }
};

// Update product function (if you need it)
export const updateProduct = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const payload = req.body; // Add validation as needed

    const updated = await prisma.product.update({
      where: { id },
      data: payload,
    });

    // Convert price back to rupees for client
    const productForClient = {
      ...updated,
      price: +(updated.price / 100).toFixed(2),
    };

    // 🚀 Emit product updated event
    productEventEmitter.emit(EVENTS.PRODUCT_UPDATED, productForClient);

    res.json({
      message: "Product updated successfully",
      product: productForClient,
    });
  } catch (error: any) {
    console.error("Update product error:", error);
    res.status(500).json({
      error: "Failed to update product",
      details: error?.message ?? "Unknown error",
    });
  }
};

// Delete product function (if you need it)
export const deleteProduct = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    await prisma.product.delete({
      where: { id },
    });

    // 🚀 Emit product deleted event
    productEventEmitter.emit(EVENTS.PRODUCT_DELETED, id);

    res.json({
      message: "Product deleted successfully",
    });
  } catch (error: any) {
    console.error("Delete product error:", error);
    res.status(500).json({
      error: "Failed to delete product",
      details: error?.message ?? "Unknown error",
    });
  }
};
export function buildProductSearch(qs: any): Prisma.ProductWhereInput {
  const { description, category, name } = qs;
  const filters: Prisma.ProductWhereInput[] = [];

  if (description) {
    filters.push({
      description: { contains: String(description), mode: "insensitive" },
    });
  }

  if (name) {
    filters.push({ name: { contains: String(name), mode: "insensitive" } });
  }

  if (category) {
    filters.push({
      category: { contains: String(category), mode: "insensitive" },
    });
  }

  return filters.length ? { AND: filters } : {};
}

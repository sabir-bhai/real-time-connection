import { Router } from "express";
import {
  createProduct,
  fetchAllProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/product.controller";

const router = Router();

router.post("/", createProduct);
router.get("/", fetchAllProduct);
router.put("/:id", updateProduct);
router.delete("/:id", deleteProduct);

export default router;

import express from "express";
import { getProducts, updateProduct } from "../services/products.service.js";

const router = express.Router();

router.get("/", async (_req, res) => {
  try {
    const data = await getProducts();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/update", async (req, res) => {
  try {
    const result = await updateProduct(req.body || {});
    res.json(result);
  } catch (error) {
    const status = /required|valid|not found|Missing required/i.test(error.message) ? 400 : 500;
    res.status(status).json({ error: error.message });
  }
});

export default router;

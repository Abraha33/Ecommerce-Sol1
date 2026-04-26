import express from "express";
import { getDictionaryEntries, queryDictionaryEntries } from "../services/dictionary.service.js";

const router = express.Router();

router.get("/", async (_req, res) => {
  try {
    const dictionaries = await getDictionaryEntries();
    res.json(dictionaries);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/query", async (req, res) => {
  try {
    const { type, q = "", limit = 20 } = req.query;

    if (!type) {
      return res.status(400).json({ error: "type query param is required" });
    }

    const result = await queryDictionaryEntries(type, q, limit);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

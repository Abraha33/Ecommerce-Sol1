import express from "express";
import { approveProposal, listProposals, rejectProposal } from "../services/proposals.service.js";

const router = express.Router();

router.get("/", async (_req, res) => {
  try {
    const proposals = await listProposals();
    res.json(proposals);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/approve", async (req, res) => {
  try {
    const result = await approveProposal(req.body?.id);
    res.json(result);
  } catch (error) {
    const status = /required|not found|already/i.test(error.message) ? 400 : 500;
    res.status(status).json({ error: error.message });
  }
});

router.post("/reject", async (req, res) => {
  try {
    const result = await rejectProposal(req.body?.id);
    res.json(result);
  } catch (error) {
    const status = /required|not found|already/i.test(error.message) ? 400 : 500;
    res.status(status).json({ error: error.message });
  }
});

export default router;

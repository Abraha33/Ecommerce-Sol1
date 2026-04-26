import { addDictionaryValue } from "./dictionary.service.js";
import { appendRow, readSheet, updateCell } from "./sheets.service.js";
import { canonicalizeFieldName, normalizeKey, normalizeValue } from "../core/validator.js";

const PROPOSALS_RANGE = "proposals!A2:F";

function toProposal(row, index) {
  return {
    row: index + 2,
    id: row[0] ?? "",
    type: row[1] ?? "",
    value: row[2] ?? "",
    user: row[3] ?? "",
    status: row[4] ?? "",
    created_at: row[5] ?? "",
  };
}

export async function listProposals() {
  const rows = await readSheet(PROPOSALS_RANGE);
  return rows.map(toProposal);
}

export async function createProposal({ type, value, user }) {
  const normalizedType = canonicalizeFieldName(String(type ?? "").trim(), String(type ?? "").trim());
  const normalizedValue = normalizeValue(value);
  const normalizedUser = String(user ?? "").trim() || "system";

  if (!normalizedType || !normalizedValue) {
    throw new Error("type and value are required to create a proposal");
  }

  const existing = await listProposals();
  const duplicate = existing.find(
    (proposal) =>
      proposal.type === normalizedType &&
      normalizeKey(proposal.value) === normalizeKey(normalizedValue) &&
      proposal.status === "pending"
  );

  if (duplicate) {
    return { created: false, id: duplicate.id };
  }

  const id = `prop_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  await appendRow("proposals!A:F", [
    id,
    normalizedType,
    normalizedValue,
    normalizedUser,
    "pending",
    new Date().toISOString(),
  ]);

  return { created: true, id };
}

async function getProposalById(id) {
  const proposalId = String(id ?? "").trim();
  if (!proposalId) {
    throw new Error("id is required");
  }

  const proposals = await listProposals();
  const proposal = proposals.find((item) => item.id === proposalId);

  if (!proposal) {
    throw new Error(`proposal ${proposalId} not found`);
  }

  return proposal;
}

export async function approveProposal(id) {
  const proposal = await getProposalById(id);

  if (proposal.status === "approved") {
    return { success: true, alreadyApproved: true, id: proposal.id };
  }

  if (proposal.status === "rejected") {
    throw new Error(`proposal ${proposal.id} is already rejected`);
  }

  await addDictionaryValue(proposal.type, proposal.value);
  await updateCell(`proposals!E${proposal.row}`, "approved");

  return { success: true, id: proposal.id, type: proposal.type, value: proposal.value };
}

export async function rejectProposal(id) {
  const proposal = await getProposalById(id);

  if (proposal.status === "rejected") {
    return { success: true, alreadyRejected: true, id: proposal.id };
  }

  if (proposal.status === "approved") {
    throw new Error(`proposal ${proposal.id} is already approved`);
  }

  await updateCell(`proposals!E${proposal.row}`, "rejected");
  return { success: true, id: proposal.id };
}

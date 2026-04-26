/**
 * Heuristic entity / row classification from normalized name text.
 */
import { normalizeText } from "./normalizer.js";

function checkFinancialEntity(normalized) {
  const keywords = [
    "BANCO",
    "BANK",
    "FINANCIAL",
    "CREDIT",
    "FUND",
    "INVESTMENT",
    "FONDO",
    "CREDITO",
    "INVERSION",
    "COOPERATIVA",
    "AHORRO",
    "PRESTAMO"
  ];

  for (const keyword of keywords) {
    if (normalized.includes(keyword)) {
      return {
        matched: true,
        confidence: 0.95,
        reason: `Contains financial keyword: ${keyword}`
      };
    }
  }
  return { matched: false };
}

function checkServiceProvider(normalized) {
  const keywords = [
    "EPS",
    "SALUD",
    "HEALTHCARE",
    "HEALTH",
    "MEDICO",
    "MEDICAL",
    "HOSPITAL",
    "CLINIC",
    "CLINICA",
    "SEGUROS",
    "INSURANCE",
    "TRANSPORT",
    "TRANSPORTE",
    "LOGISTICA",
    "LOGISTICS",
    "COURIER",
    "DELIVERY",
    "SERVICIOS",
    "SERVICES",
    "CONSULTING",
    "CONSULTORIA",
    "MAINTENANCE",
    "MANTENIMIENTO",
    "CLEANING",
    "LIMPIEZA",
    "SECURITY",
    "SEGURIDAD",
    "TELECOM",
    "TELEFONICA",
    "INTERNET",
    "UTILITY",
    "SERVICIO PUBLICO"
  ];

  for (const keyword of keywords) {
    if (normalized.includes(keyword)) {
      return {
        matched: true,
        confidence: 0.9,
        reason: `Contains service keyword: ${keyword}`
      };
    }
  }
  return { matched: false };
}

function getSupplierKeywords() {
  return [
    "MANUFACTURING",
    "MANUFACTURA",
    "PRODUCER",
    "PRODUCTOR",
    "DISTRIBUTOR",
    "DISTRIBUIDOR",
    "WHOLESALE",
    "MAYORISTA",
    "RETAIL",
    "MINORISTA",
    "EXPORTER",
    "EXPORTADOR",
    "IMPORTER",
    "IMPORTADOR",
    "SUPPLIER",
    "PROVEEDOR",
    "VENDOR",
    "VENDEDOR",
    "FACTORY",
    "FABRICA",
    "MILL",
    "MOLINO",
    "WAREHOUSE",
    "ALMACEN",
    "PACKAGING",
    "ENVASADO",
    "COMPONENTS",
    "COMPONENTES",
    "RAW",
    "MATERIA",
    "MATERIALS",
    "INDUSTRIAL",
    "INDUSTRIA"
  ];
}

export function classifyEntity(name) {
  if (!name || typeof name !== "string") {
    return {
      type: "unknown",
      confidence: 0,
      reason: "Invalid input"
    };
  }

  const normalized = normalizeText(name);
  const keywords = normalized.split(/\s+/);

  const financialMatch = checkFinancialEntity(normalized);
  if (financialMatch.matched) {
    return {
      type: "financial_entity",
      confidence: financialMatch.confidence,
      reason: financialMatch.reason
    };
  }

  const serviceMatch = checkServiceProvider(normalized);
  if (serviceMatch.matched) {
    return {
      type: "service_provider",
      confidence: serviceMatch.confidence,
      reason: serviceMatch.reason
    };
  }

  if (
    keywords.length >= 3 &&
    !keywords.some((kw) => getSupplierKeywords().includes(kw))
  ) {
    return {
      type: "individual",
      confidence: 0.6,
      reason: "Multiple words without business indicators"
    };
  }

  return {
    type: "supplier",
    confidence: 0.8,
    reason: "Default classification"
  };
}

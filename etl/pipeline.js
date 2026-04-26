import { normalizeText } from "./normalizer.js";
import { classifyEntity } from "./classifier.js";
import { parsePresentation } from "./parser.js";
import { validate } from "./validator.js";

export function runPipeline(data) {
  const processed = data.map((item) => {
    const title = item.nombre || item.name || "";
    const name = normalizeText(title);
    const classification = classifyEntity(title);

    return {
      ...item,
      nombre: title || item.nombre,
      normalized_name: name,
      entity_type: classification.type,
      classification,
      presentation: parsePresentation(title)
    };
  });

  const validation = validate(processed);

  return {
    processed,
    validation
  };
}

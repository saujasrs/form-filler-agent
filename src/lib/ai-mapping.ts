import OpenAI from "openai";
import { masterFields, normalizeFieldText } from "@/lib/master-fields";

export type ExtractedField = {
  name: string;
  id: string;
  type: string;
  label: string;
  placeholder: string;
};

export type SuggestedMapping = {
  masterField: string;
  targetField: string;
  targetLabel?: string;
  confidence: number;
  reason: string;
};

let openaiClient: OpenAI | null = null;

function getOpenAI() {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }

  if (!openaiClient) {
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }

  return openaiClient;
}

export async function suggestMappings(fields: ExtractedField[]) {
  const client = getOpenAI();

  if (!client) {
    return heuristicMappings(fields);
  }

  try {
    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You map external web form fields to a canonical customer profile schema. Return strict JSON only.",
        },
        {
          role: "user",
          content: JSON.stringify({
            canonicalFields: masterFields.map(({ key, label, aliases }) => ({
              key,
              label,
              aliases,
            })),
            targetFields: fields,
            instructions:
              "For each likely match, return mappings as an array of { masterField, targetField, targetLabel, confidence, reason }. confidence is 0 to 1. Use the input name when present, otherwise id. Only include confident customer profile mappings.",
          }),
        },
      ],
    });

    const content = completion.choices[0]?.message.content ?? "{}";
    const parsed = JSON.parse(content) as { mappings?: SuggestedMapping[] };
    const suggestions = Array.isArray(parsed.mappings) ? parsed.mappings : [];
    return suggestions.length > 0 ? suggestions : heuristicMappings(fields);
  } catch (error) {
    console.warn("OpenAI mapping failed, using heuristic fallback", error);
    return heuristicMappings(fields);
  }
}

export function heuristicMappings(fields: ExtractedField[]): SuggestedMapping[] {
  const used = new Set<string>();

  const mapped = masterFields.map((masterField): SuggestedMapping | null => {
      let best: { field: ExtractedField; score: number; reason: string } | null = null;

      for (const field of fields) {
        const targetField = field.name || field.id;
        if (!targetField || used.has(targetField)) {
          continue;
        }

        const haystack = normalizeFieldText(
          [field.name, field.id, field.label, field.placeholder, field.type].filter(Boolean).join(" "),
        );

        const directKey = normalizeFieldText(masterField.key);
        const directLabel = normalizeFieldText(masterField.label);
        const aliasScore = masterField.aliases.reduce((score, alias) => {
          return haystack.includes(normalizeFieldText(alias)) ? Math.max(score, 0.86) : score;
        }, 0);

        let score = aliasScore;
        if (haystack.includes(directKey) || haystack.includes(directLabel)) {
          score = Math.max(score, 0.94);
        }

        if (masterField.key === "annualIncome" && haystack.includes("gross")) {
          score = Math.max(score, 0.9);
        }

        if (masterField.key === "dateOfBirth" && haystack.includes("dob")) {
          score = Math.max(score, 0.96);
        }

        if (!best || score > best.score) {
          best = {
            field,
            score,
            reason: score >= 0.9 ? "Strong label/name match" : "Heuristic alias match",
          };
        }
      }

      if (!best || best.score < 0.68) {
        return null;
      }

      const targetField = best.field.name || best.field.id;
      used.add(targetField);

      return {
        masterField: masterField.key,
        targetField,
        targetLabel: best.field.label || best.field.placeholder || targetField,
        confidence: Number(best.score.toFixed(2)),
        reason: best.reason,
      };
    });

  return mapped.filter((item): item is SuggestedMapping => item !== null);
}

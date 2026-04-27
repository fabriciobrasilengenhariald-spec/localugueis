import { GoogleGenAI, Type } from "@google/genai";
import { Asset } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const ASSET_SCHEMA = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      id: { type: Type.STRING, description: "O código numérico do ativo ou produto." },
      description: { type: Type.STRING, description: "A descrição completa do ativo." },
      history: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            date: { type: Type.STRING, description: "Data no formato DD/MM/AAAA." },
            type: { type: Type.STRING, description: "Tipo de documento (ex: NFE, REC)." },
            number: { type: Type.STRING, description: "Número do documento." },
            su: { type: Type.STRING, description: "O código SU mencionado." },
            supplierCode: { type: Type.STRING, description: "Código numérico do fornecedor." },
            supplierName: { type: Type.STRING, description: "Nome completo do fornecedor/empresa." }
          },
          required: ["date", "type", "number", "supplierName"]
        }
      }
    },
    required: ["id", "description", "history"]
  }
};

export async function parseAssetText(text: string): Promise<Asset[]> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Transforme o seguinte texto bruto em uma lista estruturada de ativos e seu histórico de documentos. 
      O texto contém blocos que começam com um ID e nome de produto, seguidos por uma ou mais linhas de documentos (Data - Tipo / Número - SU - Código - Empresa).
      
      Texto:
      ${text}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: ASSET_SCHEMA as any
      }
    });

    const result = JSON.parse(response.text || "[]");
    return result;
  } catch (error) {
    console.error("Erro ao processar texto com Gemini:", error);
    throw new Error("Não foi possível processar o texto enviado. Verifique se o formato está correto.");
  }
}

import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface PredictionInput {
  ProductID: number;
  Inventory: number;
  Price: number;
  Discount: number;
  Day: number;
  Promotional: number;
  Category_Clothing: number;
  Category_Electronics: number;
  Category_Furniture: number;
  Category_Grocery: number;
  Seasonality_High: number;
  Seasonality_Low: number;
  Seasonality_Medium: number;
  Seasonality_None: number;
  Competitor_Price: number;
}

export interface PredictionResult {
  predictedUnits: number;
  predictedRevenue: number;
  explanation: string;
}

export interface RecommendationResult {
  action: "Increase" | "Decrease" | "Maintain";
  percentageChange: number;
  reason: string;
}

export const predictSales = async (input: PredictionInput): Promise<PredictionResult> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Predict the units sold for a product with the following details:
      ProductID: ${input.ProductID}
      Current Inventory: ${input.Inventory}
      Price: ${input.Price}
      Discount: ${input.Discount}%
      Day of Year: ${input.Day}
      Promotional: ${input.Promotional ? "Yes" : "No"}
      Category: ${input.Category_Clothing ? "Clothing" : input.Category_Electronics ? "Electronics" : input.Category_Furniture ? "Furniture" : "Grocery"}
      Seasonality: ${input.Seasonality_High ? "High" : input.Seasonality_Medium ? "Medium" : input.Seasonality_Low ? "Low" : "None"}
      Competitor Price: ${input.Competitor_Price}
      
      Provide the prediction in JSON format with 'predictedUnits' (number) and 'explanation' (string).`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          predictedUnits: { type: Type.NUMBER },
          explanation: { type: Type.STRING },
        },
        required: ["predictedUnits", "explanation"],
      },
    },
  });

  const data = JSON.parse(response.text || "{}");
  return {
    predictedUnits: data.predictedUnits || 0,
    predictedRevenue: (data.predictedUnits || 0) * input.Price,
    explanation: data.explanation || "",
  };
};

export const getPriceRecommendation = async (input: PredictionInput & { daysSinceLastSale?: number }): Promise<RecommendationResult> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Analyze the pricing strategy for:
      ProductID: ${input.ProductID}
      Current Price: ${input.Price}
      Competitor Price: ${input.Competitor_Price}
      Inventory: ${input.Inventory}
      Discount: ${input.Discount}%
      Promotional: ${input.Promotional ? "Yes" : "No"}
      Category: ${input.Category_Clothing ? "Clothing" : input.Category_Electronics ? "Electronics" : input.Category_Furniture ? "Furniture" : "Grocery"}
      Seasonality: ${input.Seasonality_High ? "High" : input.Seasonality_Medium ? "Medium" : input.Seasonality_Low ? "Low" : "None"}
      Days Since Last Sale: ${input.daysSinceLastSale || 0}
      
      Suggest if we should Increase, Decrease, or Maintain the price. 
      Provide a dynamic percentage change based on market conditions, inventory pressure, and sales velocity.
      If the product is slow-moving (Days Since Last Sale > 14), prioritize a discount to clear stock.
      Return JSON with 'action', 'percentageChange', and 'reason'.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          action: { type: Type.STRING, enum: ["Increase", "Decrease", "Maintain"] },
          percentageChange: { type: Type.NUMBER },
          reason: { type: Type.STRING },
        },
        required: ["action", "percentageChange", "reason"],
      },
    },
  });

  return JSON.parse(response.text || "{}") as RecommendationResult;
};

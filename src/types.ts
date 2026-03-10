export interface SaleData {
  ProductID: number;
  Inventory: number;
  Units_Sold: number;
  OrderAmount: number;
  Forecast: number;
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
  Price_Diff: number;
  Price_Change: number;
  Sales_Rate: number;
  Revenue: number;
  Competitiveness: number;
}

export type TabType = "dashboard" | "prediction" | "recommendation" | "simulation" | "performance";

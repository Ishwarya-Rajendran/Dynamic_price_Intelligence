import React, { useState, useEffect, useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  ComposedChart,
  Scatter,
  Cell,
} from "recharts";
import {
  LayoutDashboard,
  TrendingUp,
  BrainCircuit,
  Sliders,
  BarChart3,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Package,
  Calendar,
  Sun,
  Cloud,
  Info,
  AlertCircle,
  Loader2,
  Search,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import Papa from "papaparse";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

import {
  predictSales,
  getPriceRecommendation,
  type PredictionInput,
  type PredictionResult,
  type RecommendationResult,
} from "./services/pricingService";
import { type SaleData, type TabType } from "./types";

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const Card = ({
  children,
  className,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
}) => (
  <div
    className={cn(
      "bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden",
      className,
    )}
  >
    {(title || subtitle) && (
      <div className="px-6 py-4 border-b border-slate-100">
        {title && (
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        )}
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
    )}
    <div className="p-6">{children}</div>
  </div>
);

const Metric = ({
  label,
  value,
  trend,
  icon: Icon,
  prefix = "",
}: {
  label: string;
  value: string | number;
  trend?: number;
  icon: any;
  prefix?: string;
}) => (
  <Card className="flex flex-col gap-1">
    <div className="flex items-center justify-between mb-2">
      <div className="p-2 bg-slate-50 rounded-lg">
        <Icon className="w-5 h-5 text-slate-600" />
      </div>
      {trend !== undefined && (
        <div
          className={cn(
            "flex items-center text-xs font-medium px-2 py-1 rounded-full",
            trend >= 0
              ? "bg-emerald-50 text-emerald-600"
              : "bg-rose-50 text-rose-600",
          )}
        >
          {trend >= 0 ? (
            <ArrowUpRight className="w-3 h-3 mr-1" />
          ) : (
            <ArrowDownRight className="w-3 h-3 mr-1" />
          )}
          {Math.abs(trend)}%
        </div>
      )}
    </div>
    <p className="text-sm font-medium text-slate-500">{label}</p>
    <h4 className="text-2xl font-bold text-slate-900">
      {prefix}
      {value}
    </h4>
  </Card>
);

// --- Main App ---

export default function App() {
  const [data, setData] = useState<SaleData[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [selectedProduct, setSelectedProduct] = useState<number | "All">("All");

  // Prediction State
  const [predictInput, setPredictInput] = useState<PredictionInput>({
    ProductID: 231,
    Inventory: 127,
    Price: 20,
    Discount: 0,
    Day: 70,
    Promotional: 0,
    Category_Clothing: 0,
    Category_Electronics: 0,
    Category_Furniture: 1,
    Category_Grocery: 0,
    Seasonality_High: 0,
    Seasonality_Low: 0,
    Seasonality_Medium: 1,
    Seasonality_None: 0,
    Competitor_Price: 50.4,
  });
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [predicting, setPredicting] = useState(false);

  // Recommendation State
  const [recommendation, setRecommendation] =
    useState<RecommendationResult | null>(null);
  const [recommending, setRecommending] = useState(false);

  // Simulation State
  const [simPrice, setSimPrice] = useState(199.99);
  const [simResult, setSimResult] = useState<PredictionResult | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const response = await fetch("/src/data.csv");
        const csvText = await response.text();
        Papa.parse(csvText, {
          header: true,
          dynamicTyping: true,
          complete: (results) => {
            const parsedData = (results.data as any[])
              .filter((row) => row.ProductID)
              .map((row: any) => ({
                ...row,
                Revenue:
                  row.Revenue || (row.Units_Sold || 0) * (row.Price || 0),
              })) as SaleData[];
            setData(parsedData);
            setLoading(false);
          },
        });
      } catch (error) {
        console.error("Error loading data:", error);
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const products = useMemo(
    () => ["All", ...new Set(data.map((d) => d.ProductID))],
    [data],
  );

  const filteredData = useMemo(() => {
    if (selectedProduct === "All") return data;
    return data.filter((d) => d.ProductID === selectedProduct);
  }, [data, selectedProduct]);

  const stats = useMemo(() => {
    if (filteredData.length === 0)
      return { totalRevenue: 0, totalUnits: 0, avgPrice: 0 };
    const totalRevenue = filteredData.reduce(
      (acc, curr) => acc + (curr.Revenue || 0),
      0,
    );
    const totalUnits = filteredData.reduce(
      (acc, curr) => acc + (curr.Units_Sold || 0),
      0,
    );
    const avgPrice =
      filteredData.reduce((acc, curr) => acc + (curr.Price || 0), 0) /
      filteredData.length;
    return { totalRevenue, totalUnits, avgPrice };
  }, [filteredData]);

  const handlePredict = async () => {
    setPredicting(true);
    try {
      const res = await predictSales(predictInput);
      setPrediction(res);
    } catch (error) {
      console.error(error);
    } finally {
      setPredicting(false);
    }
  };

  const handleRecommend = async () => {
    setRecommending(true);
    try {
      // Calculate days since last sale for the selected product
      const productSales = data.filter(
        (d) => d.ProductID === predictInput.ProductID && d.Units_Sold > 0,
      );
      let daysSinceLastSale = 0;
      if (productSales.length > 0) {
        // Since we don't have a real date string in the new dataset, we use 'Day' as a proxy
        const lastSaleDay = Math.max(...productSales.map((d) => d.Day));
        const latestOverallDay = Math.max(...data.map((d) => d.Day));
        daysSinceLastSale = latestOverallDay - lastSaleDay;
      } else {
        daysSinceLastSale = 30; // Default if never sold
      }

      const res = await getPriceRecommendation({
        ...predictInput,
        daysSinceLastSale,
      });
      setRecommendation(res);
    } catch (error) {
      console.error(error);
    } finally {
      setRecommending(false);
    }
  };

  // Debounced simulation
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (activeTab === "simulation") {
        const res = await predictSales({ ...predictInput, Price: simPrice });
        setSimResult(res);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [simPrice, activeTab]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 text-slate-400 animate-spin" />
          <p className="text-slate-500 font-medium">
            Loading intelligence system...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#F8FAFC]">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="p-6">
          <div className="flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-bold text-lg tracking-tight">PriceIntel</h1>
          </div>

          <nav className="space-y-1">
            {[
              { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
              { id: "prediction", label: "Price Prediction", icon: BarChart3 },
              {
                id: "recommendation",
                label: "AI Recommendations",
                icon: BrainCircuit,
              },
              { id: "simulation", label: "Price Simulator", icon: Sliders },
              { id: "performance", label: "Performance", icon: TrendingUp },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as TabType)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all",
                  activeTab === item.id
                    ? "bg-slate-900 text-white shadow-lg shadow-slate-200"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900",
                )}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-auto p-6">
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
            <div className="flex items-center gap-2 mb-2">
              <Info className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                System Status
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-sm font-medium text-slate-700">
                AI Engine Ready
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8">
        <header className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight">
              {activeTab === "dashboard" && "Market Insights"}
              {activeTab === "prediction" && "Demand Forecasting"}
              {activeTab === "recommendation" && "AI Strategy"}
              {activeTab === "simulation" && "Price Sandbox"}
              {activeTab === "performance" && "Product Rankings"}
            </h2>
            <p className="text-slate-500 mt-1">
              {activeTab === "dashboard" &&
                "Real-time overview of your pricing performance."}
              {activeTab === "prediction" &&
                "Predict sales volume based on various market factors."}
              {activeTab === "recommendation" &&
                "Let AI suggest the optimal price for maximum revenue."}
              {activeTab === "simulation" &&
                "Test different pricing scenarios instantly."}
              {activeTab === "performance" &&
                "Identify your top-performing assets."}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <select
                value={selectedProduct}
                onChange={(e) =>
                  setSelectedProduct(
                    e.target.value === "All" ? "All" : parseInt(e.target.value),
                  )
                }
                className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition-all appearance-none cursor-pointer"
              >
                {products.map((p) => (
                  <option key={p} value={p}>
                    {p === "All" ? "All Products" : `Product ID: ₹{p}`}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === "dashboard" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Metric
                    label="Total Revenue"
                    value={stats.totalRevenue.toLocaleString()}
                    prefix="₹"
                    trend={12}
                    icon={TrendingUp}
                  />
                  <Metric
                    label="Units Sold"
                    value={stats.totalUnits.toLocaleString()}
                    trend={8}
                    icon={Package}
                  />
                  <Metric
                    label="Avg. Price Point"
                    value={stats.avgPrice.toFixed(2)}
                    prefix="₹"
                    trend={-2}
                    icon={BarChart3}
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card
                    title="Revenue Trends"
                    subtitle="Daily revenue performance over time"
                  >
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={filteredData}>
                          <defs>
                            <linearGradient
                              id="colorRev"
                              x1="0"
                              y1="0"
                              x2="0"
                              y2="1"
                            >
                              <stop
                                offset="5%"
                                stopColor="#0F172A"
                                stopOpacity={0.1}
                              />
                              <stop
                                offset="95%"
                                stopColor="#0F172A"
                                stopOpacity={0}
                              />
                            </linearGradient>
                          </defs>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="#E2E8F0"
                          />
                          <XAxis
                            dataKey="Day"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: "#64748B" }}
                          />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: "#64748B" }}
                          />
                          <Tooltip
                            contentStyle={{
                              borderRadius: "12px",
                              border: "none",
                              boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="Revenue"
                            stroke="#0F172A"
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#colorRev)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>

                  <Card
                    title="Price vs. Competitor"
                    subtitle="Our price vs market average"
                  >
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={filteredData}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="#E2E8F0"
                          />
                          <XAxis
                            dataKey="Day"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: "#64748B" }}
                          />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: "#64748B" }}
                          />
                          <Tooltip
                            contentStyle={{
                              borderRadius: "12px",
                              border: "none",
                              boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                            }}
                          />
                          <Legend
                            verticalAlign="top"
                            align="right"
                            iconType="circle"
                          />
                          <Line
                            type="monotone"
                            dataKey="Price"
                            stroke="#0F172A"
                            strokeWidth={2}
                            dot={{ r: 4 }}
                            activeDot={{ r: 6 }}
                            name="Our Price"
                          />
                          <Line
                            type="monotone"
                            dataKey="Competitor_Price"
                            stroke="#94A3B8"
                            strokeWidth={2}
                            strokeDasharray="5 5"
                            dot={false}
                            name="Competitor"
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>

                  <Card
                    title="Inventory vs. Sales"
                    subtitle="Stock levels vs units sold"
                  >
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={filteredData}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="#E2E8F0"
                          />
                          <XAxis
                            dataKey="Day"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: "#64748B" }}
                          />
                          <YAxis
                            yAxisId="left"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: "#64748B" }}
                          />
                          <YAxis
                            yAxisId="right"
                            orientation="right"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: "#64748B" }}
                          />
                          <Tooltip
                            contentStyle={{
                              borderRadius: "12px",
                              border: "none",
                              boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                            }}
                          />
                          <Bar
                            yAxisId="left"
                            dataKey="Units_Sold"
                            fill="#0F172A"
                            radius={[4, 4, 0, 0]}
                            name="Units Sold"
                          />
                          <Line
                            yAxisId="right"
                            type="monotone"
                            dataKey="Inventory"
                            stroke="#F59E0B"
                            strokeWidth={2}
                            name="Inventory"
                          />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>

                  <Card
                    title="Sales Distribution by Category"
                    subtitle="Sales volume by product category"
                  >
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={[
                            {
                              name: "Clothing",
                              sales: filteredData
                                .filter((d) => d.Category_Clothing === 1)
                                .reduce((a, b) => a + (b.Units_Sold || 0), 0),
                            },
                            {
                              name: "Electronics",
                              sales: filteredData
                                .filter((d) => d.Category_Electronics === 1)
                                .reduce((a, b) => a + (b.Units_Sold || 0), 0),
                            },
                            {
                              name: "Furniture",
                              sales: filteredData
                                .filter((d) => d.Category_Furniture === 1)
                                .reduce((a, b) => a + (b.Units_Sold || 0), 0),
                            },
                            {
                              name: "Grocery",
                              sales: filteredData
                                .filter((d) => d.Category_Grocery === 1)
                                .reduce((a, b) => a + (b.Units_Sold || 0), 0),
                            },
                          ]}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="#E2E8F0"
                          />
                          <XAxis
                            dataKey="name"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: "#64748B" }}
                          />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: "#64748B" }}
                          />
                          <Tooltip
                            contentStyle={{
                              borderRadius: "12px",
                              border: "none",
                              boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                            }}
                          />
                          <Bar
                            dataKey="sales"
                            fill="#0F172A"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === "prediction" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <Card className="lg:col-span-1" title="Forecasting Parameters">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Product ID
                      </label>
                      <select
                        className="w-full p-2 border border-slate-200 rounded-xl bg-white"
                        value={predictInput.ProductID}
                        onChange={(e) =>
                          setPredictInput({
                            ...predictInput,
                            ProductID: parseInt(e.target.value),
                          })
                        }
                      >
                        {products
                          .filter((p) => p !== "All")
                          .map((p) => (
                            <option key={p} value={p}>
                              ID: {p}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Target Price (₹)
                      </label>
                      <input
                        type="number"
                        className="w-full p-2 border border-slate-200 rounded-xl"
                        value={predictInput.Price}
                        onChange={(e) =>
                          setPredictInput({
                            ...predictInput,
                            Price: parseFloat(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Competitor Price (₹)
                      </label>
                      <input
                        type="number"
                        className="w-full p-2 border border-slate-200 rounded-xl"
                        value={predictInput.Competitor_Price}
                        onChange={(e) =>
                          setPredictInput({
                            ...predictInput,
                            Competitor_Price: parseFloat(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Inventory Level
                      </label>
                      <input
                        type="number"
                        className="w-full p-2 border border-slate-200 rounded-xl"
                        value={predictInput.Inventory}
                        onChange={(e) =>
                          setPredictInput({
                            ...predictInput,
                            Inventory: parseInt(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Discount (%)
                      </label>
                      <input
                        type="number"
                        className="w-full p-2 border border-slate-200 rounded-xl"
                        value={predictInput.Discount}
                        onChange={(e) =>
                          setPredictInput({
                            ...predictInput,
                            Discount: parseInt(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="promotional"
                          checked={predictInput.Promotional === 1}
                          onChange={(e) =>
                            setPredictInput({
                              ...predictInput,
                              Promotional: e.target.checked ? 1 : 0,
                            })
                          }
                          className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                        />
                        <label
                          htmlFor="promotional"
                          className="text-sm text-slate-700"
                        >
                          Promotional
                        </label>
                      </div>
                    </div>
                    <button
                      onClick={handlePredict}
                      disabled={predicting}
                      className="w-full bg-slate-900 text-white py-3 rounded-xl font-semibold hover:bg-slate-800 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {predicting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <BarChart3 className="w-4 h-4" />
                      )}
                      Generate Forecast
                    </button>
                  </div>
                </Card>

                <div className="lg:col-span-2 space-y-6">
                  {prediction ? (
                    <>
                      <div className="grid grid-cols-2 gap-6">
                        <Metric
                          label="Expected Units Sold"
                          value={prediction.predictedUnits}
                          icon={Package}
                        />
                        <Metric
                          label="Predicted Revenue"
                          value={prediction.predictedRevenue.toFixed(2)}
                          prefix="₹"
                          icon={TrendingUp}
                        />
                      </div>
                      <Card
                        title="AI Analysis"
                        className="bg-slate-900 text-white border-none"
                      >
                        <div className="flex gap-4">
                          <BrainCircuit className="w-6 h-6 text-slate-400 shrink-0" />
                          <div>
                            <p className="text-slate-300 leading-relaxed">
                              {prediction.explanation}
                            </p>
                          </div>
                        </div>
                      </Card>
                    </>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center">
                      <div className="p-4 bg-slate-50 rounded-full mb-4">
                        <BarChart3 className="w-8 h-8 text-slate-300" />
                      </div>
                      <h3 className="text-lg font-semibold text-slate-900">
                        No Forecast Generated
                      </h3>
                      <p className="text-slate-500 max-w-xs mx-auto mt-2">
                        Adjust the parameters and click "Generate Forecast" to
                        see AI-driven demand predictions.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "recommendation" && (
              <div className="space-y-8">
                <Card className="max-w-4xl mx-auto">
                  <div className="flex flex-col items-center text-center p-8">
                    <div className="p-4 bg-indigo-50 rounded-full mb-6">
                      <BrainCircuit className="w-12 h-12 text-indigo-600" />
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900 mb-2">
                      Smart Price Optimization
                    </h3>
                    <p className="text-slate-500 max-w-lg mb-8">
                      Our AI analyzes historical trends, competitor moves, and
                      current inventory to suggest the most profitable price
                      point.
                    </p>

                    <div className="w-full max-w-md space-y-4 mb-8">
                      <select
                        className="w-full p-3 border border-slate-200 rounded-xl bg-white text-center font-medium"
                        value={predictInput.ProductID}
                        onChange={(e) =>
                          setPredictInput({
                            ...predictInput,
                            ProductID: parseInt(e.target.value),
                          })
                        }
                      >
                        {products
                          .filter((p) => p !== "All")
                          .map((p) => (
                            <option key={p} value={p}>
                              Product ID: {p}
                            </option>
                          ))}
                      </select>
                      <button
                        onClick={handleRecommend}
                        disabled={recommending}
                        className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 flex items-center justify-center gap-2"
                      >
                        {recommending ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <TrendingUp className="w-5 h-5" />
                        )}
                        Analyze & Recommend
                      </button>
                    </div>

                    {recommendation && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="w-full grid grid-cols-1 md:grid-cols-2 gap-6 text-left"
                      >
                        <div
                          className={cn(
                            "p-6 rounded-2xl border flex flex-col items-center text-center relative",
                            recommendation.action === "Decrease"
                              ? "bg-rose-50 border-rose-100"
                              : "bg-emerald-50 border-emerald-100",
                          )}
                        >
                          {recommendation.reason.includes("not been sold") && (
                            <div className="absolute top-3 right-3 px-2 py-1 bg-rose-600 text-white text-[10px] font-bold rounded-full uppercase tracking-tighter">
                              Slow Moving
                            </div>
                          )}
                          <span className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">
                            Suggested Action
                          </span>
                          <h4
                            className={cn(
                              "text-3xl font-black mb-1",
                              recommendation.action === "Increase"
                                ? "text-emerald-600"
                                : "text-rose-600",
                            )}
                          >
                            {recommendation.action} Price
                          </h4>
                          <p className="text-slate-600 font-medium">
                            by {recommendation.percentageChange}%
                          </p>
                        </div>
                        <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col">
                          <span className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">
                            AI Reasoning
                          </span>
                          <p className="text-slate-700 text-sm leading-relaxed">
                            {recommendation.reason}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </Card>
              </div>
            )}

            {activeTab === "simulation" && (
              <div className="space-y-8">
                <Card
                  className="max-w-3xl mx-auto"
                  title="Price Sensitivity Simulator"
                >
                  <div className="space-y-8">
                    <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex items-center justify-between mb-6">
                        <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
                          Adjust Price
                        </span>
                        <span className="text-2xl font-bold text-slate-900">
                          ₹{simPrice.toFixed(2)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={predictInput.Price * 0.5}
                        max={predictInput.Price * 1.5}
                        step="0.01"
                        value={simPrice}
                        onChange={(e) =>
                          setSimPrice(parseFloat(e.target.value))
                        }
                        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
                      />
                      <div className="flex justify-between mt-2 text-xs font-medium text-slate-400">
                        <span>-50%</span>
                        <span>Base Price: ₹{predictInput.Price}</span>
                        <span>+50%</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                      <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
                        <p className="text-sm font-medium text-slate-500 mb-1">
                          Predicted Sales
                        </p>
                        <div className="flex items-baseline gap-2">
                          <h4 className="text-3xl font-bold text-slate-900">
                            {simResult ? simResult.predictedUnits : "..."}
                          </h4>
                          <span className="text-sm text-slate-400">units</span>
                        </div>
                      </div>
                      <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
                        <p className="text-sm font-medium text-slate-500 mb-1">
                          Predicted Revenue
                        </p>
                        <div className="flex items-baseline gap-2">
                          <h4 className="text-3xl font-bold text-slate-900">
                            ₹
                            {simResult
                              ? simResult.predictedRevenue.toLocaleString(
                                  undefined,
                                  { minimumFractionDigits: 2 },
                                )
                              : "..."}
                          </h4>
                        </div>
                      </div>
                    </div>

                    {simResult && (
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={[
                              {
                                name: "Current",
                                revenue:
                                  stats.totalRevenue /
                                  (filteredData.length || 1),
                              },
                              {
                                name: "Simulated",
                                revenue: simResult.predictedRevenue,
                              },
                            ]}
                          >
                            <CartesianGrid
                              strokeDasharray="3 3"
                              vertical={false}
                              stroke="#E2E8F0"
                            />
                            <XAxis
                              dataKey="name"
                              axisLine={false}
                              tickLine={false}
                            />
                            <YAxis axisLine={false} tickLine={false} />
                            <Tooltip
                              contentStyle={{
                                borderRadius: "12px",
                                border: "none",
                                boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                              }}
                            />
                            <Bar
                              dataKey="revenue"
                              fill="#0F172A"
                              radius={[4, 4, 0, 0]}
                            >
                              <Cell fill="#E2E8F0" />
                              <Cell fill="#0F172A" />
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>
                </Card>
              </div>
            )}

            {activeTab === "performance" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card
                    title="Top Products by Revenue"
                    subtitle="Last 30 days performance"
                  >
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          layout="vertical"
                          data={[...new Set(data.map((d) => d.ProductID))]
                            .map((id) => ({
                              name: `ID: ₹{id}`,
                              revenue: data
                                .filter((d) => d.ProductID === id)
                                .reduce((a, b) => a + (b.Revenue || 0), 0),
                            }))
                            .sort((a, b) => b.revenue - a.revenue)}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            horizontal={false}
                            stroke="#E2E8F0"
                          />
                          <XAxis
                            type="number"
                            axisLine={false}
                            tickLine={false}
                            hide
                          />
                          <YAxis
                            dataKey="name"
                            type="category"
                            axisLine={false}
                            tickLine={false}
                            width={150}
                            tick={{ fontSize: 12, fill: "#64748B" }}
                          />
                          <Tooltip
                            contentStyle={{
                              borderRadius: "12px",
                              border: "none",
                              boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                            }}
                          />
                          <Bar
                            dataKey="revenue"
                            fill="#0F172A"
                            radius={[0, 4, 4, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>

                  <Card
                    title="Sales Velocity Ranking"
                    subtitle="Units sold per day average"
                  >
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          layout="vertical"
                          data={[...new Set(data.map((d) => d.ProductID))]
                            .map((id) => ({
                              name: `ID: ₹{id}`,
                              velocity:
                                data
                                  .filter((d) => d.ProductID === id)
                                  .reduce(
                                    (a, b) => a + (b.Units_Sold || 0),
                                    0,
                                  ) /
                                (data.filter((d) => d.ProductID === id)
                                  .length || 1),
                            }))
                            .sort((a, b) => b.velocity - a.velocity)}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            horizontal={false}
                            stroke="#E2E8F0"
                          />
                          <XAxis
                            type="number"
                            axisLine={false}
                            tickLine={false}
                            hide
                          />
                          <YAxis
                            dataKey="name"
                            type="category"
                            axisLine={false}
                            tickLine={false}
                            width={150}
                            tick={{ fontSize: 12, fill: "#64748B" }}
                          />
                          <Tooltip
                            contentStyle={{
                              borderRadius: "12px",
                              border: "none",
                              boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                            }}
                          />
                          <Bar
                            dataKey="velocity"
                            fill="#F59E0B"
                            radius={[0, 4, 4, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </div>

                <Card title="Product Trend Matrix">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-slate-100">
                          <th className="pb-4 font-semibold text-slate-500 text-sm">
                            Product
                          </th>
                          <th className="pb-4 font-semibold text-slate-500 text-sm">
                            Status
                          </th>
                          <th className="pb-4 font-semibold text-slate-500 text-sm">
                            Inventory
                          </th>
                          <th className="pb-4 font-semibold text-slate-500 text-sm">
                            Price Stability
                          </th>
                          <th className="pb-4 font-semibold text-slate-500 text-sm">
                            Revenue Share
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {products
                          .filter((p) => p !== "All")
                          .map((id) => {
                            const pData = data.filter(
                              (d) => d.ProductID === id,
                            );
                            const totalRev = pData.reduce(
                              (a, b) => a + (b.Revenue || 0),
                              0,
                            );
                            const share =
                              (totalRev / (stats.totalRevenue || 1)) * 100;
                            return (
                              <tr
                                key={id}
                                className="hover:bg-slate-50 transition-colors"
                              >
                                <td className="py-4 font-medium text-slate-900">
                                  Product ID: {id}
                                </td>
                                <td className="py-4">
                                  <span className="px-2 py-1 bg-emerald-50 text-emerald-600 text-xs font-bold rounded-full">
                                    Rising
                                  </span>
                                </td>
                                <td className="py-4 text-slate-600 text-sm">
                                  {pData[pData.length - 1]?.Inventory || 0}{" "}
                                  units
                                </td>
                                <td className="py-4">
                                  <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                    <div className="w-3/4 h-full bg-slate-900" />
                                  </div>
                                </td>
                                <td className="py-4 font-semibold text-slate-900">
                                  {share.toFixed(1)}%
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

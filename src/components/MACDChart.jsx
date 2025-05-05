import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { Button } from "./ui/button";
import { Select } from "./ui/select"; // Your custom Select component
import { Card, CardContent } from "./ui/card";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "./features/ThemeContext";
import { PostStockAnalysis } from "./apis/post";
import { host } from "../utilities/util";
import { stockAnalysisAPI } from "./apis/stockAnalysis";

const MACDChart = () => {
  const { theme, setTheme } = useTheme();
  const [symbol, setSymbol] = useState("INFY");
  const [timeframe, setTimeframe] = useState("day");
  const [macdType, setMacdType] = useState("12,26,9");
  const [stockData, setStockData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  // const timeframes = ["15 sec", "30 sec", "1 min", "3 min", "5 min", "15 min", "30 min", "day"];
  const timeframes = [
    "minute",
    "day",
    "3minute",
    "5minute",
    "10minute",
    "15minute",
    "30minute",
    "60minute",
  ];

  const macdTypes = [
    "12,26,9",
    "24,52,18",
    "48,104,36",
    "144,312,108",
    "240,520,180",
    "720,1560,540",
    "1440,3120,1080",
  ];

  const fetchMACDData = async () => {
    setLoading(true);
    setError("");
    try {
      const payload = {
        symbol: symbol,
        interval: timeframe,
        macd: macdType,
      };
      const response = await stockAnalysisAPI(payload);

      // Clearly map backend JSON to your frontend format
      const formattedData = response.data.timestamp.map((time, idx) => ({
        timestamp: new Date(response.data.timestamp[idx]),
        fast_current: response.data.fast_current[idx],
        slow_current: response.data.slow_current[idx],
        fast_prev1: response.data.fast_prev1[idx],
        slow_prev1: response.data.slow_prev1[idx],
        fast_prev2: response.data.fast_prev2[idx],
        slow_prev2: response.data.slow_prev2[idx],
      }));

      setStockData(formattedData);
    } catch (e) {
      setError("Failed to fetch MACD data.");
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 dark:bg-gray-800 p-6">
      <Card className="w-full max-w-2xl p-6 bg-gray-800 dark:bg-gray-900 shadow-lg rounded-2xl">
        <CardContent>
          {/* Theme Toggle Button */}
          <div className="flex justify-between">
            <h2 className="text-xl font-bold text-white">MACD Stock Chart</h2>
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="text-gray-400"
            >
              {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
          {/* Dropdown Selection */}
          <div className="grid grid-cols-3 gap-4 mt-4">
            <Select value={symbol} onChange={(e) => setSymbol(e.target.value)}>
              <option value="INFY">INFY</option>
              <option value="TCS">TCS</option>
              <option value="RELIANCE">RELIANCE</option>
              <option value="HDFCBANK">HDFC BANK</option>
            </Select>

            <Select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
            >
              {timeframes.map((tf) => (
                <option key={tf} value={tf}>
                  {tf}
                </option>
              ))}
            </Select>

            <Select
              value={macdType}
              onChange={(e) => setMacdType(e.target.value)}
            >
              {macdTypes.map((macd) => (
                <option key={macd} value={macd}>
                  {macd}
                </option>
              ))}
            </Select>
          </div>
          {/* Fetch Data Button */}
          <Button
            className="w-full mt-4"
            onClick={fetchMACDData}
            disabled={loading}
          >
            {loading ? "Loading..." : "Fetch Data"}
          </Button>
          {error && <p className="text-red-500 text-center mt-2">{error}</p>}
          {/* Chart */}
          {error && (
            <div className="text-red-500 text-center mb-4">{error}</div>
          )}
          {stockData.length > 0 && (
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={stockData}>
                <XAxis
                  dataKey="timestamp"
                  tickFormatter={(time) => new Date(time).toLocaleString()}
                />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="fast_current"
                  stroke="#8884d8"
                  name="Fast EMA Current"
                />
                <Line
                  type="monotone"
                  dataKey="slow_current"
                  stroke="#ff7300"
                  name="Slow EMA Current"
                />
                <Line
                  type="monotone"
                  dataKey="fast_prev1"
                  stroke="#82ca9d"
                  name="Fast EMA Prev1"
                  strokeDasharray="3 3"
                />
                <Line
                  type="monotone"
                  dataKey="slow_prev1"
                  stroke="#ffc658"
                  name="Slow EMA Prev1"
                  strokeDasharray="3 3"
                />
                <Line
                  type="monotone"
                  dataKey="fast_prev2"
                  stroke="#83a6ed"
                  name="Fast EMA Prev2"
                  strokeDasharray="5 5"
                />
                <Line
                  type="monotone"
                  dataKey="slow_prev2"
                  stroke="#8dd1e1"
                  name="Slow EMA Prev2"
                  strokeDasharray="3 3"
                />
                <CartesianGrid stroke="#ccc" strokeDasharray="5 5" />
                <Tooltip />
              </LineChart>
            </ResponsiveContainer>
          )}
          {stockData.length > 0 && (
            <Button
              className="mt-4 w-full cursor-pointer"
              onClick={() =>
                navigate("/macd-detailed-view", { state: { stockData } })
              }
            >
              View Detailed Chart
            </Button>
          )}
          ~{" "}
        </CardContent>
      </Card>
    </div>
  );
};

export default MACDChart;

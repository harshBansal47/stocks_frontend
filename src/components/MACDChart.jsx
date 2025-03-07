import React, { useState } from "react";
import axios from "axios";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Button } from "./ui/button";
import { Select } from "./ui/select"; // Your custom Select component
import { Card, CardContent } from "./ui/card";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "./features/ThemeContext";
import { PostStockAnalysis } from "./apis/post";

const MACDChart = () => {
  const { theme, setTheme } = useTheme();
  const [symbol, setSymbol] = useState("INFY");
  const [timeframe, setTimeframe] = useState("day");
  const [macdType, setMacdType] = useState("12,26,9");
  const [stockData, setStockData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // const timeframes = ["15 sec", "30 sec", "1 min", "3 min", "5 min", "15 min", "30 min", "day"];
  const timeframes = ["15 sec", "30 sec", "1 min", "3 min", "5 min", "15 min", "30 min", "day"];
  const macdTypes = ["12,26,9", "24,52,18", "48,104,36", "144,312,108"];

  const fetchMACDData = async () => {
    setLoading(true);
    setError("");
    try {
      const payload = {
        symbol: symbol,
        interval: timeframe,
        macd: macdType,
      };
      const response = await PostStockAnalysis(JSON.stringify(payload))
      setStockData(response.data);
    } catch (err) {
      setError("Failed to fetch MACD data. Please try again.");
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

            <Select value={timeframe} onChange={(e) => setTimeframe(e.target.value)}>
              {timeframes.map((tf) => (
                <option key={tf} value={tf}>
                  {tf}
                </option>
              ))}
            </Select>

            <Select value={macdType} onChange={(e) => setMacdType(e.target.value)}>
              {macdTypes.map((macd) => (
                <option key={macd} value={macd}>
                  {macd}
                </option>
              ))}
            </Select>
          </div>

          {/* Fetch Data Button */}
          <Button className="w-full mt-4" onClick={fetchMACDData} disabled={loading}>
            {loading ? "Loading..." : "Fetch Data"}
          </Button>

          {error && <p className="text-red-500 text-center mt-2">{error}</p>}

          {/* Chart */}
          {stockData.length > 0 && (
            <div className="mt-6">
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={stockData}>
                  <XAxis dataKey="date" hide />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="MACD" stroke="blue" name="MACD Line" />
                  <Line type="monotone" dataKey="Signal" stroke="red" name="Signal Line" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default MACDChart;

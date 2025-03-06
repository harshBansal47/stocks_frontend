import React, { useState } from "react";
import axios from "axios";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

const MACDChart = () => {
  const [symbol, setSymbol] = useState("INFY");
  const [timeframe, setTimeframe] = useState("day");
  const [macdType, setMacdType] = useState("12,26,9");
  const [stockData, setStockData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const timeframes = ["15sec", "30sec", "1min", "3min", "5min", "15min", "30min", "day"];
  const macdTypes = ["12,26,9", "24,52,18", "48,104,36", "144,312,108"];

  const fetchMACDData = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await axios.get(`http://127.0.0.1:5000/stock-analysis?symbol=${symbol}&interval=${timeframe}&macd=${macdType}`);
      setStockData(response.data);
    } catch (err) {
      setError("Failed to fetch MACD data. Please try again.");
    }
    setLoading(false);
  };

  return (
    <div style={{ textAlign: "center", padding: "20px" }}>
      <h2>Stock MACD Indicator</h2>

      {/* Dropdowns for selecting Symbol, Timeframe, and MACD Type */}
      <div style={{ marginBottom: "20px" }}>
        <select value={symbol} onChange={(e) => setSymbol(e.target.value)}>
          <option value="INFY">INFY</option>
          <option value="TCS">TCS</option>
          <option value="RELIANCE">RELIANCE</option>
          <option value="HDFCBANK">HDFC BANK</option>
        </select>

        <select value={timeframe} onChange={(e) => setTimeframe(e.target.value)}>
          {timeframes.map((tf) => (
            <option key={tf} value={tf}>
              {tf}
            </option>
          ))}
        </select>

        <select value={macdType} onChange={(e) => setMacdType(e.target.value)}>
          {macdTypes.map((macd) => (
            <option key={macd} value={macd}>
              {macd}
            </option>
          ))}
        </select>

        <button onClick={fetchMACDData} disabled={loading} style={{ marginLeft: "10px" }}>
          {loading ? "Loading..." : "Fetch Data"}
        </button>
      </div>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {/* Chart */}
      {stockData.length > 0 && (
        <ResponsiveContainer width="80%" height={400}>
          <LineChart data={stockData}>
            <XAxis dataKey="date" hide />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="MACD" stroke="blue" name="MACD Line" />
            <Line type="monotone" dataKey="Signal" stroke="red" name="Signal Line" />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

export default MACDChart;

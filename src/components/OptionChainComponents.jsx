import React from "react";
import { Typography } from "@mui/material";

const OptionChainTable = ({ optionChain }) => {
  if (!optionChain?.oc) return null;

  return (
    <div className="mt-6">
      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
        Options Chain
      </Typography>
      <div className="overflow-x-auto border rounded">
        <table className="min-w-full text-sm text-center">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-2">Strike</th>
              <th className="p-2">Type</th>
              <th className="p-2">Last Price</th>
              <th className="p-2">IV</th>
              <th className="p-2">Delta</th>
              <th className="p-2">Theta</th>
              <th className="p-2">Gamma</th>
              <th className="p-2">Vega</th>
              <th className="p-2">OI</th>
              <th className="p-2">Volume</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(optionChain.oc).map(([strike, data]) => (
              ["ce", "pe"].map((type) => (
                <tr key={`${strike}-${type}`} className={type === "ce" ? "bg-green-50" : "bg-purple-50"}>
                  <td className="p-2">{strike}</td>
                  <td className="p-2">{type.toUpperCase()}</td>
                  <td className="p-2">{data[type]?.last_price ?? "-"}</td>
                  <td className="p-2">{data[type]?.implied_volatility?.toFixed(2) ?? "-"}</td>
                  <td className="p-2">{data[type]?.greeks?.delta?.toFixed(3) ?? "-"}</td>
                  <td className="p-2">{data[type]?.greeks?.theta?.toFixed(2) ?? "-"}</td>
                  <td className="p-2">{data[type]?.greeks?.gamma?.toFixed(5) ?? "-"}</td>
                  <td className="p-2">{data[type]?.greeks?.vega?.toFixed(2) ?? "-"}</td>
                  <td className="p-2">{data[type]?.oi ?? "-"}</td>
                  <td className="p-2">{data[type]?.volume ?? "-"}</td>
                </tr>
              ))
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default OptionChainTable;
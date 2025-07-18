import React from "react";
import { FixedSizeList as List, ListChildComponentProps } from "react-window";
import PopupModal from "./PopupModel";
import { AddStocksModalProps } from "../interfaces";
import Loading from "../../utilities/loading";

const AddStocksModal: React.FC<AddStocksModalProps> = ({
  show,
  onClose,
  searchQuery,
  filteredStocks,
  selectedStocks,
  onSearchChange,
  onToggleStock,
  onAddStocks,
  mode = "watchlist",
  bucketName,
  onCategoryChange,
  selectedCategory,
  loading
}) => {
  if (!show) return null;

  const categories = ["Equity", "FNO", "Currency", "Commodity"];

  const Row = ({ index, style }: ListChildComponentProps) => {
    const stock = filteredStocks[index];
    const isSelected = selectedStocks.some(
      (s) => s.security_id === stock.security_id
    );

    return (
      <div
        key={stock.security_id}
        style={style}
        className={`flex items-center justify-between px-4 py-2 ${isSelected ? "bg-blue-50" : "hover:bg-gray-50"
          }`}
      >
        <div className="leading-tight">
          <div className="font-medium flex items-center gap-2">
            {stock.symbol_name}
            {stock.fno_true && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-purple-100 text-purple-800 border border-purple-300">
                FNO
              </span>
            )}
          </div>
          <div className="text-sm text-gray-500">
            {stock.underlying_symbol}{" "}
            {stock.instrument_type && `• ${stock.instrument_type}`}
          </div>
        </div>
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onToggleStock(stock)}
        />
      </div>
    );
  };

  const getModalTitle = () => {
    if (mode === "bucket") {
      return `Add Stocks to Bucket${bucketName ? `: ${bucketName}` : ""}`;
    }
    return "Add Stocks to Watchlist";
  };

  return (
    <PopupModal title={getModalTitle()} width="500px" onClose={onClose}>
      {/* Search Input */}
      <input
        type="text"
        placeholder="Search stocks..."
        className="w-full p-2 border rounded"
        value={searchQuery}
        onChange={onSearchChange}
      />

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 my-2">
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => onCategoryChange?.(category)}
            className={`px-3 py-1 text-sm rounded border ${selectedCategory === category
              ? "bg-blue-600 text-white border-blue-600"
              : "bg-white text-gray-700 border-gray-300"
              } hover:bg-blue-50`}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Stock List */}
      <div className="h-64 overflow-y-auto border mt-2">
        {
          loading ? (
            <div className="flex items-center justify-center h-full">
              <svg
                className="animate-spin h-6 w-6 text-blue-500"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                />
              </svg>
            </div>
          ) : filteredStocks.length > 0 ? (
            <List
              height={250}
              itemCount={filteredStocks.length}
              itemSize={50}
              width="100%"
            >
              {Row}
            </List>
          ) : (
            <div className="text-sm text-gray-400 text-center p-4">
              No results found.
            </div>
          )
        }
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end space-x-2 mt-4">
        <button
          className="px-4 py-2 text-sm bg-gray-100 rounded-md hover:bg-gray-200"
          onClick={onClose}
        >
          Cancel
        </button>
        <button
          className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
          disabled={selectedStocks.length === 0}
          onClick={onAddStocks}
        >
          Add Selected ({selectedStocks.length})
        </button>
      </div>
    </PopupModal>
  );
};

export default AddStocksModal;

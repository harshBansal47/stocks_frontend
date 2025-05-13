import { useState, useCallback } from "react";
import { debounce } from "lodash";
import { DhanStock } from "../interfaces";
import { host } from "../../utilities/util";
import { GetSearchInstruments } from "../apis/get";

export const useStockSearch = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [filteredStocks, setFilteredStocks] = useState<DhanStock[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("Equity");

  const fetchFilteredStocks = async (query: string, category = selectedCategory) => {
    if (!query.trim()) {
      setFilteredStocks([]);
      return;
    }
  
    try {
      const searchparams = {
        "query":query,
        "category":category
      }
      const res = await GetSearchInstruments(searchparams)
      setFilteredStocks(res || []);
    } catch (err) {
      console.error("🔍 Error fetching filtered stocks:", err);
    }
  };

  const debouncedFetchStocks = useCallback(
    debounce((query: string) => {
      fetchFilteredStocks(query, selectedCategory);
    }, 400),
    [selectedCategory]
  );
  
  const onCategoryChange = (category: string) => {
    setSelectedCategory(category);
    fetchFilteredStocks(searchQuery, category); // re-trigger with current query
  };
  

  const onSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    debouncedFetchStocks(value);
  };

  return {
    searchQuery,
    setSearchQuery,
    filteredStocks,
    setFilteredStocks,
    selectedCategory,
    setSelectedCategory,
    onSearchChange,
    onCategoryChange,
  };
  
};

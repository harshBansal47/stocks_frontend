import { useState, useEffect, useRef } from "react";
import { toast } from "react-toastify";
import { useAuth } from "../features/AuthContext";
import { saveFilterAPI, applyFilterAPI } from "../apis/post";
import { GetFilters, GetFetchVariableNames } from "../apis/get";
import { removeFilterAPI } from "../apis/delete";

export function useFilters() {
  const { user, authorized } = useAuth();
  const userId = user?.userId;
  const [filters, setFilters] = useState([]);
  const [availableFilters, setAvailableFilters] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState(null);
  const [variableSuggestions, setVariableSuggestions] = useState([]);
const [codeInput, setCodeInput] = useState(`
def filter_name():
  if L3_1mtf_36_78_27_SL_PAST1 > 0 and L1_15stf_vwap_cur > 0:
    return "Mom-stf(BUY)"
  else:
    return "NO"
`);

  const [applyMultiple, setApplyMultiple] = useState(false);
  const [filteredStocks, setFilteredStocks] = useState([]);
  const [unfilteredStocks, setUnfilteredStocks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [enableBacktest, setEnableBacktest] = useState(false);
  const [backtestDate, setBacktestDate] = useState(null);
  const [applyingFilter, setApplyingFilter] = useState(false);
  const fetchFiltersCalled = useRef(false);



  useEffect(() => {
    // Only fetch filters and variable names if the user is authenticated
    if (!authorized) {
      return;
    }

    if (fetchFiltersCalled.current) return;
    fetchFiltersCalled.current = true;
    fetchFilters();
    fetchVariableNames();
  }, [authorized]); 

  const fetchFilters = async () => {
    try {
      const response = await GetFilters();
      if (response.status === "success") {
        setAvailableFilters(response?.data?.filters || []);
        toast.success("Filters loaded successfully!");
      } else {
        toast.error(response.data.message || "Failed to load filters.");
      }
    } catch (error) {
      toast.error("Error fetching filters!");
    }
  };

  const fetchVariableNames = async () => {
    try {
      const response = await GetFetchVariableNames();
      if (response.status === "success") {
        setVariableSuggestions(
          Array.isArray(response?.data?.variables)
            ? response.data.variables
            : []
        );
      } else {
        toast.error(response.data.message || "Failed to load variable names.");
      }
    } catch (error) {
      toast.error("Error fetching variable names!");
    }
  };

  const extractVariablesFromFunctionCode = (code, currentFunctionName) => {
    const noStrings = code.replace(
      /("""[\s\S]*?"""|'''[\s\S]*?'''|(["']))(?:(?!\2)[^\\]|\\.)*?\2/g,
      ""
    );
    const tokens = noStrings
      .split(/[^A-Za-z0-9_]+/)
      .filter((token) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(token));
    const keywords = new Set([
      "def",
      "if",
      "else",
      "return",
      "and",
      "or",
      "not",
      "True",
      "False",
    ]);
    return [
      ...new Set(
        tokens.filter(
          (t) =>
            !keywords.has(t) &&
            !t.startsWith("evaluate_") &&
            t !== currentFunctionName
        )
      ),
    ];
  };

  const handleAddFilter = async () => {
    if (!codeInput.trim()) return;
    const functionDefs = codeInput
      .split(/(?=^def\s+)/gm)
      .map((def) => def.trim())
      .filter((def) => def.startsWith("def"));
    if (!functionDefs.length)
      return toast.warning("No valid function definitions found!");

    const functions = functionDefs.map((codeBlock) => {
      const name =
        codeBlock.match(/def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/)?.[1] ||
        "unknown_func";
      const variables = extractVariablesFromFunctionCode(codeBlock, name);
      return { function_name: name, function_code: codeBlock, variables };
    });

    const groupName = functions.map((f) => f.function_name).join("_");
    const payload = applyMultiple
      ? {
          apply_multiple: true,
          function_name: groupName,
          functions,
        }
      : {
          function_name: functions[0].function_name,
          function_code: functions[0].function_code,
          variables: functions[0].variables,
          apply_multiple: false,
        };

    try {
      toast.info("Adding filter...");
      const response = await saveFilterAPI(payload);
      const { status, message, data } = response;
      if (status === "success") {
        toast.success(message || "Filter added successfully!");
        if (applyMultiple) {
          const newGroup = {
            _id: data.group_id,
            function_name: groupName,
            function_code: functions.map((f) => f.function_code).join("\n\n"),
            isGroup: true,
            filter_ids: data.filter_ids,
          };
          setAvailableFilters((prev) => [...prev, newGroup]);
          setSelectedFilter(newGroup);
        } else {
          const newFilter = {
            _id: data.filter_id,
            function_name: functions[0].function_name,
            function_code: functions[0].function_code,
            isGroup: false,
          };
          setAvailableFilters((prev) => [...prev, newFilter]);
          setSelectedFilter(newFilter);
        }
        setCodeInput("");
      } else {
        toast.error(message || "Failed to add filter.");
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Unexpected error occurred while adding filter!"
      );
    }
  };

  const handleRemoveFilter = async () => {
    if (filters.length === 0) return;
    try {
      toast.info("Removing filters...");
      const response = await removeFilterAPI({
        filters,
      });
      const { status, message } = response;
      if (status === "success") {
        toast.success(message || "Filter removed successfully!");
        setFilters((prev) => prev.filter((id) => !filters.includes(id)));
        setAvailableFilters((prev) =>
          prev.filter((f) => !filters.includes(f._id))
        );
        if (filters.includes(selectedFilter?._id)) setSelectedFilter(null);
      } else {
        toast.error(message || "Failed to remove filters.");
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Unexpected error occurred while removing filter!"
      );
    }
  };

  const handleFilterToggle = (filterId, function_code) => {
    setFilters((prev) => {
      const isSelected = prev.includes(filterId);
      const newFilters = isSelected
        ? prev.filter((id) => id !== filterId)
        : [...prev, filterId];
      // console.log("DATA ", prev);
      if (selectedFilter && selectedFilter._id === filterId) {
        if (newFilters.length > 0) {
          const lastId = newFilters[newFilters.length - 1];
          const lastCode = availableFilters.find(
            (filter) => filter._id === lastId
          )?.function_code;
          setSelectedFilter({ _id: lastId, function_code: lastCode });
        } else {
          setSelectedFilter(null);
        }
      } else if (!isSelected) {
        setSelectedFilter({ _id: filterId, function_code });
      }

      return newFilters;
    });
  };

  const applyFilters = async (selected_buckets) => {
    if (filters.length === 0) {
      toast.warning("Please select at least one filter!");
      return;
    }

    if (!selected_buckets || selected_buckets.length === 0) {
      toast.warning("Please select at least one bucket!");
      return;
    }

    // setLoading(true);
    // toast.info("Applying filters...");
    setApplyingFilter(true);
    try {
      const payload = {
        filterIds: filters,
        bucketIds: selected_buckets,
        userId:userId 
      };

      if (enableBacktest && backtestDate) {
        payload.backtest_at = new Date(backtestDate).toISOString()
      }

      const response = await applyFilterAPI(payload);
      const { status, message, data } = response;
      if (status !== "success" || !data) {
        toast.error(message || "Invalid response from server!");
        return;
      }

      setFilteredStocks(data.passed_stocks || []);
      setUnfilteredStocks(data.failed_stocks || []);
      toast.success(message || "Filters applied successfully!");
    } catch (error) {
      setFilteredStocks([]);
      setUnfilteredStocks([]);
      toast.error(
        error?.response?.data?.message ||
          "Unexpected error occurred while applying filters!"
      );
    } finally {
      setApplyingFilter(false);
      setLoading(false);
    }
  };

  return {
    filters,
    setFilters,
    availableFilters,
    selectedFilter,
    setSelectedFilter,
    variableSuggestions,
    codeInput,
    setCodeInput,
    applyMultiple,
    setApplyMultiple,
    filteredStocks,
    setFilteredStocks,
    unfilteredStocks,
    setUnfilteredStocks,
    loading,
    setLoading,
    applyingFilter,
    setApplyingFilter,
    enableBacktest,
    setEnableBacktest,
    backtestDate,
    setBacktestDate,
    handleAddFilter,
    handleRemoveFilter,
    fetchFilters,
    fetchVariableNames,
    handleFilterToggle,
    applyFilters,
  };
}

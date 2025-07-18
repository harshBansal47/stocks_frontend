import { DateTimePicker } from "@mui/x-date-pickers/DateTimePicker";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterLuxon } from "@mui/x-date-pickers/AdapterLuxon";
import { useEffect, useState } from "react";
import { Check, X, Filter, Plus, Minus, Loader, ArrowLeft, CalendarDays, } from "lucide-react";
import { Switch } from "@headlessui/react";
import { useNavigate } from "react-router-dom";
import AceEditor from "react-ace";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "ace-builds/src-noconflict/mode-python";
import "ace-builds/src-noconflict/theme-github";
import "ace-builds/src-noconflict/ext-language_tools";
import { StockTag } from "../components/StockTooltipComponent";
import ManualOrderPopup from "../components/ManualOrderPopup";
import { useFilters } from "../components/hooks/useFilters";
import OrderSettingsSection from "../components/OrderSettingsSection";
import RightSidebar from "../components/LogicBuilderSidebar";
import { Select, MenuItem, Checkbox, ListItemText, InputLabel, FormControl, } from "@mui/material";
import { GetBuckets } from "../components/apis/get";
import { useAuth } from "../components/features/AuthContext";
import DeleteFilterModal from "../components/DeleteFilterModal";

export default function FilterInterface() {
  const navigate = useNavigate();
  const [selectedStock, setSelectedStock] = useState(null);
  const [buckets, setBuckets] = useState([]);
  const [selectedBucketIds, setSelectedBucketIds] = useState([]);
  const [deleteFilter, setDeleteFilter] = useState(false);
  const { authorized, token, user } = useAuth()
  const {
    filters,
    availableFilters,
    selectedFilter,
    variableSuggestions,
    codeInput,
    setCodeInput,
    applyMultiple,
    setApplyMultiple,
    filteredStocks,
    unfilteredStocks,
    loading,
    enableBacktest,
    setEnableBacktest,
    backtestDate,
    setBacktestDate,
    applyingFilter,
    handleAddFilter,
    handleRemoveFilter,
    handleFilterToggle,
    applyFilters,
  } = useFilters();

  const customCompleter = {
    getCompletions: (editor, session, pos, prefix, callback) => {
      if (!prefix) return callback(null, []);
      const suggestions = (
        Array.isArray(variableSuggestions) ? variableSuggestions : []
      ).map((variable) => ({
        caption: variable,
        value: variable,
        meta: "variable",
      }));
      callback(null, suggestions);
    },
  };

  useEffect(() => {
    const langTools = window.ace.acequire("ace/ext/language_tools");
    langTools.addCompleter(customCompleter);
  }, [variableSuggestions]);

  useEffect(() => {
    const fetchBuckets = async () => {
      if (!authorized) return;

      try {
        const response = await GetBuckets();
        const data = response.data;
        setBuckets(data || []);
      } catch (err) {
      }
    };

    fetchBuckets();
  }, [authorized]);

  const classNames = (...classes) => classes.filter(Boolean).join(" ");

  return (
    <>
      <div className="min-h-screen bg-gray-50 p-4 md:p-6 overflow-auto">
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-6">
          {/* 🔁 Main Content Section */}
          <div className="space-y-6">
            <div className="absolute top-2 left-4 z-50">
              <button
                onClick={() => navigate("/dashboard")}
                className="text-blue-600 hover:text-blue-800 flex items-center space-x-1"
              >
                <ArrowLeft size={18} />
                <span className="text-sm md:text-base">Back to Dashboard</span>
              </button>
            </div>

            {loading && (
              <div className="absolute inset-0 bg-gray-900 bg-opacity-50 flex items-center justify-center z-50">
                <div className="flex items-center space-x-2 text-white text-lg">
                  <Loader className="animate-spin h-6 w-6" />
                  <span>Applying filters, please wait...</span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 w-full">
              {/* Available Filters */}
              <div className="bg-white rounded-lg shadow flex flex-col w-full h-[400px] overflow-hidden">
                <div className="px-4 py-3 border-b flex flex-col md:flex-row md:justify-between md:items-center space-y-2 md:space-y-0">
                  <h2 className="text-lg md:text-xl font-semibold flex items-center">
                    <Filter className="mr-2 h-5 w-5" /> Available Filters
                  </h2>

                  <div className="flex items-center space-x-3">
                    {/* ⬇ Bucket Multi-Select */}
                    <FormControl sx={{ minWidth: 180 }} size="small">
                      <InputLabel
                        id="bucket-multi-select-label"
                        className="text-sm"
                      >
                        Select Buckets
                      </InputLabel>
                      <Select
                        labelId="bucket-multi-select-label"
                        id="bucket-multi-select"
                        multiple
                        value={selectedBucketIds}
                        onChange={(e) => setSelectedBucketIds(e.target.value)}
                        renderValue={(selected) =>
                          selected.length === 0
                            ? "None Selected"
                            : `${selected.length} selected`
                        }
                        label="Select Buckets"
                        className="bg-white text-xs"
                      >
                        {buckets.map((bucket) => (
                          <MenuItem key={bucket._id} value={bucket._id}>
                            <Checkbox
                              checked={selectedBucketIds.includes(bucket._id)}
                            />
                            <ListItemText primary={bucket.name} />
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>

                    {/* Backtest Toggle */}
                    <label
                      htmlFor="enableBacktest"
                      className="flex items-center cursor-pointer text-xs text-gray-600"
                    >
                      <input
                        id="enableBacktest"
                        type="checkbox"
                        checked={enableBacktest}
                        onChange={() => setEnableBacktest(!enableBacktest)}
                        className="mr-2"
                      />{" "}
                      Backtest
                    </label>
                  </div>
                </div>

                <div className="p-3 space-y-2 flex-1 overflow-auto">
                  {availableFilters.length > 0 ? (
                    availableFilters.map((filter) => (
                      <div
                        key={filter._id}
                        className="flex items-center p-2 rounded-md hover:bg-gray-50 cursor-pointer"
                        onClick={() =>
                          handleFilterToggle(filter._id, filter.function_code)
                        }
                      >
                        <div
                          className={`w-5 h-5 border rounded-md mr-3 flex items-center justify-center ${filters.includes(filter._id)
                              ? "bg-blue-500 border-blue-500"
                              : "bg-white border-gray-300"
                            }`}
                        >
                          {filters.includes(filter._id) && (
                            <Check className="h-4 w-4 text-white" />
                          )}
                        </div>
                        <span className="text-sm">{filter.function_name}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-gray-500 text-sm text-center mt-4">
                      No filters available. Please add a filter to begin.
                    </div>
                  )}

                  {selectedFilter && (
                    <div className="bg-white rounded-lg shadow p-4 mt-4">
                      <h3 className="text-lg md:text-xl font-semibold mb-2">
                        Function Code
                      </h3>
                      <pre className="bg-gray-100 p-4 rounded-md whitespace-pre-wrap max-h-60 overflow-auto text-sm">
                        {selectedFilter.function_code}
                      </pre>
                    </div>
                  )}

                  {enableBacktest && (
                    <div className="bg-gray-50 border rounded-md p-3 space-y-2 mt-2">
                      <label className="text-sm font-medium flex items-center text-gray-600">
                        <CalendarDays className="mr-2 w-4 h-4" /> Select
                        Backtest Date & Time
                      </label>
                      <LocalizationProvider dateAdapter={AdapterLuxon}>
                        {/* <DateTimePicker
                          label={null}
                          value={backtestDate}
                          onChange={(newDate) => setBacktestDate(newDate)}
                          maxDateTime={new Date()}
                         
                          ampm >
                            <TextField
                              {...params}
                              fullWidth
                              size="small"
                              className="!text-sm !bg-white !rounded-md"
                            />
                          </DateTimePicker> */}
                        <DateTimePicker timeSteps={{ minutes: 1 }} onChange={(newDate) => setBacktestDate(newDate)} value={backtestDate} maxDateTime={new Date()} />
                      </LocalizationProvider>
                    </div>
                  )}
                </div>

                <div className="p-4 border-t">
                  <button
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md flex items-center justify-center"
                    onClick={() => applyFilters(selectedBucketIds)}
                  >
                    <Filter className="mr-2 h-4 w-4" />{" "}
                    {enableBacktest ? "Backtest Strategy" : "Apply Filters"}
                    {applyingFilter && " ..."}
                    {applyingFilter && (
                      <Loader className="animate-spin h-4 w-4 ml-2" />
                    )}
                  </button>
                </div>
              </div>

              {/* Create Filter Section */}
              <div className="bg-white rounded-lg shadow flex flex-col w-full h-[400px] overflow-hidden">
                <div className="px-4 py-3 border-b">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg md:text-xl font-semibold flex items-center">
                      <Plus className="mr-2 h-5 w-5" /> Create Filters
                    </h2>
                    <div className="flex items-center space-x-3">
                      <span className="text-sm text-gray-800">
                        Apply Multiple
                      </span>
                      <Switch
                        checked={applyMultiple}
                        onChange={setApplyMultiple}
                        className={classNames(
                          applyMultiple ? "bg-blue-600" : "bg-gray-300",
                          "relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus:outline-none"
                        )}
                      >
                        <span
                          className={classNames(
                            applyMultiple ? "translate-x-6" : "translate-x-1",
                            "inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
                          )}
                        />
                      </Switch>
                    </div>
                  </div>
                </div>

                <div className="p-3 flex flex-col flex-1 overflow-auto">
                  {
                    deleteFilter && (
                      <DeleteFilterModal
                        filters={availableFilters.filter(f => selectedFilter._id === f._id)}
                        onConfirm={() => {
                          handleRemoveFilter();
                          setDeleteFilter(false);
                        }}
                        onCancel={() => setDeleteFilter(false)}
                      />
                    )
                  }

                  <div className="w-full" style={{ height: "250px" }}>
                    <AceEditor
                      placeholder="Write your Python code here"
                      mode="python"
                      theme="github"
                      name="pythonEditor"
                      width="100%"
                      height="100%"
                      fontSize={14}
                      showPrintMargin
                      showGutter
                      highlightActiveLine
                      value={codeInput}
                      
                      onChange={(newCode) => setCodeInput(newCode)}
                      setOptions={{
                        enableBasicAutocompletion: true,
                        enableLiveAutocompletion: true,
                        enableSnippets: false,
                        showLineNumbers: true,
                        tabSize: 2,
                      }}
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 mt-4">
                    <button
                      className="w-full sm:w-auto px-4 py-2 text-sm bg-green-600 hover:bg-green-700 text-white rounded-md flex items-center justify-center"
                      onClick={handleAddFilter}
                    >
                      <Plus className="mr-2 h-4 w-4" /> Add
                    </button>
                    <button
                      className="w-full sm:w-auto px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-md flex items-center justify-center"
                      onClick={() => setDeleteFilter(!deleteFilter)}
                    >
                      <Minus className="mr-2 h-4 w-4" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Filtered Stocks and Order Settings */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 w-full">
              <div className="bg-white rounded-lg shadow w-full max-h-[300px] overflow-auto">
                <div className="px-4 py-3 border-b sticky top-0 bg-white z-10">
                  <h2 className="text-lg md:text-xl font-semibold flex items-center">
                    <Check className="mr-2 h-5 w-5" /> Filtered Stocks
                  </h2>
                </div>
                <div className="p-3 pt-6">
                  <div className="flex flex-wrap gap-2 ml-4 mb-4">
                    {filteredStocks.map((stock) => (
                      <div
                        key={stock.symbol}
                        onClick={() => setSelectedStock(stock)}
                      >
                        <StockTag stock={stock} isPassed={true} />
                      </div>
                    ))}
                  </div>
                </div>
                {selectedStock && (
                  <ManualOrderPopup
                    isOpen={!!selectedStock}
                    selectedStock={selectedStock}
                    onClose={() => setSelectedStock(null)}
                  />
                )}
              </div>

              {/* Order Settings */}
              <OrderSettingsSection />
            </div>

            {/* Unmatched Stocks Section */}
            <div className="w-full mt-4">
              <div className="bg-white rounded-lg shadow max-h-[300px] overflow-auto">
                <div className="px-4 py-3 border-b sticky top-0 bg-white z-10">
                  <h2 className="text-lg md:text-xl font-semibold flex items-center">
                    <X className="mr-2 h-5 w-5" /> Stocks That Do Not Match
                    Filter Criteria
                  </h2>
                </div>
                <div className="p-3 pt-6 pb-6">
                  <div className="flex flex-wrap gap-2 ml-4 mb-4">
                    {unfilteredStocks.map((stock) => (
                      <StockTag
                        key={stock.symbol}
                        stock={stock}
                        isPassed={false}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ⏩ Sidebar Column */}
          <RightSidebar />
        </div>
      </div>

      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss={false}
        draggable={false}
        pauseOnHover
        style={{ zIndex: 9999, position: "fixed" }}
      />
    </>
  );
}

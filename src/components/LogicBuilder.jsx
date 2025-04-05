import { useState, useEffect, useRef } from "react";
import { Check, X, Filter, Plus, Minus, Loader, ArrowLeft } from "lucide-react";
import axios from "axios";
import { Route, useNavigate } from 'react-router-dom'
import AceEditor from "react-ace";
import { toast, ToastContainer } from "react-toastify";  // ✅ Import Toasts
import "react-toastify/dist/ReactToastify.css";  // ✅ Toastify CSS 
import "ace-builds/src-noconflict/mode-python";
import "ace-builds/src-noconflict/theme-github";
import "ace-builds/src-noconflict/ext-language_tools";
import { host } from "../utilities/util";

export default function FilterInterface() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState([]);  // Selected filters by user
  const [availableFilters, setAvailableFilters] = useState([]);
  const fetchFiltersCalled = useRef(false);// All filters available from the database
  const [codeInput, setCodeInput] = useState(`def evaluate_condition2():
    """
    Evaluates the given logical condition based on global variable values.
    Returns "Mom-5mtf" if the condition is met, otherwise returns "No".
    """

    if L3_1mtf_3CH_72_156_54_Gp > 30 and L3_1mtf_12_26_9_FL_CUR < 0 and (L3_1mtf_12_26_9_FL_PAST2 - L3_1mtf_12_26_9_FL_PAST1) <= (L3_1mtf_12_26_9_FL_PAST1 - L3_1mtf_12_26_9_FL_CUR):
        return "Mom-5mtf"
    else:
        return "No"
`);
  const [stocks, setStocks] = useState([]);
  const [filteredStocks, setFilteredStocks] = useState([]);
  const [unfilteredStocks, setUnfilteredStocks] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState(null);
  const [variableSuggestions, setVariableSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  // ✅ Show Toast Notification
  const showToast = (message, type = "info") => {
    if (type === "success") toast.success(message);
    else if (type === "error") toast.error(message);
    else if (type === "warning") toast.warning(message);
    else toast.info(message);
  };
  // Fetch available filters from the API on component mount
  useEffect(() => {
    if (fetchFiltersCalled.current) return;  // ✅ Prevent duplicate calls
    fetchFiltersCalled.current = true;

    const fetchFilters = async () => {
      try {
        toast.info("Fetching filters...");
        const response = await axios.get(`${host}get-filters`);

        if (response.data.status === "success") {
          const filters = response?.data?.data?.filters || [];
          setAvailableFilters(filters);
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
        const response = await axios.get(`${host}get-filter-variables`);

        if (response.data.status === "success") {
          const variables = response?.data?.data?.variables || [];
          setVariableSuggestions(Array.isArray(variables) ? variables : []);
        } else {
          setVariableSuggestions([]);
          toast.error(response.data.message || "Failed to load variable names.");
        }
      } catch (error) {
        setVariableSuggestions([]);
        toast.error("Error fetching variable names!");
      }
    };

    fetchVariableNames();
    fetchFilters();
  }, []);



  const customCompleter = {
    getCompletions: (editor, session, pos, prefix, callback) => {
      if (!prefix) return callback(null, []);  // No suggestions if prefix is empty

      // Ensure variableSuggestions is an array before calling map()
      const suggestions = (Array.isArray(variableSuggestions) ? variableSuggestions : []).map((variable) => ({
        caption: variable,  // Displayed in suggestions list
        value: variable,    // Inserted when selected
        meta: "variable"    // Category shown in the dropdown
      }));

      callback(null, suggestions);
    }
  };

  useEffect(() => {
    const langTools = window.ace.acequire("ace/ext/language_tools");
    langTools.addCompleter(customCompleter);
  }, [variableSuggestions]);

  // Handle adding a custom filter via the editor
  const handleAddFilter = async () => {
    if (!codeInput.trim()) return;

    const functionNameMatch = codeInput.match(/def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/);
    if (!functionNameMatch) {
      showToast("Invalid function format!", "warning");
      return;
    }

    const functionName = functionNameMatch[1];

    // ✅ Extract variables from codeInput before sending
    const extractVariablesFromFunctionCode = (code) => {
      // Step 1: Remove all strings (single, double, triple-quoted)
      const noStrings = code
        .replace(/("""[\s\S]*?""")|('''[\s\S]*?''')|(["'])(?:(?!\3)[^\\]|\\.)*?\3/g, "");

      // Step 2: Tokenize by non-word characters
      const tokens = noStrings
        .split(/[^A-Za-z0-9_]+/)
        .filter((token) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(token));

      // Step 3: Filter out known Python keywords, builtins, and function names
      const keywords = new Set([
        "def", "if", "else", "return", "and", "or", "not", "True", "False",
      ]);

      // Also remove any token that's likely a function name (starts with 'evaluate_')
      return [...new Set(tokens.filter(
        (t) => !keywords.has(t) && !t.startsWith("evaluate_") && t !== "Mom"
      ))];
    };



    const usedVariables = extractVariablesFromFunctionCode(codeInput);
    console.log("Extracted variables:", usedVariables);

    try {
      showToast("Adding filter...", "info");

      const response = await axios.post(`${host}save-filter`, {
        function_code: codeInput,
        function_name: functionName,
        variables: usedVariables,
      });

      const { status, message, data } = response.data;

      if (status === "success") {
        showToast(message || "Filter added successfully!", "success");

        setAvailableFilters((prev) => [
          ...prev,
          {
            _id: data?.filter_id,
            function_name: functionName,
            function_code: codeInput,
          },
        ]);
        // Optional UX polish: auto-select or auto-scroll to the new filter
        setSelectedFilter({ _id: data?.filter_id, function_code: codeInput });
        setCodeInput("");
      } else {
        showToast(message || "Failed to add filter.", "error");
      }

    } catch (error) {
      const msg =
        error?.response?.data?.message || "Unexpected error occurred while adding filter!";
      showToast(msg, "error");
    }

  };


  const handleFilterToggle = (filterId, function_code) => {
    setFilters((prev) =>
      prev.includes(filterId)
        ? prev.filter((id) => id !== filterId) // Remove filter from selected filters
        : [...prev, filterId] // Add filter to selected filters
    );

    // Show the function code of the selected filter and ensure only one filter code is displayed
    setSelectedFilter((prev) =>
      prev && prev._id === filterId ? null : { _id: filterId, function_code }
    );
  };

  // Handle removing a filter from both selected filters and available filters
  const handleRemoveFilter = async () => {
    try {
      if (filters.length === 0) return;

      showToast("Removing filters...", "info");

      const response = await axios.delete(`${host}remove-filter`, {
        data: { filters },
        headers: { "Content-Type": "application/json" },
      });

      const { status, message } = response.data;

      if (status === "success") {
        showToast(message || "Filter removed successfully!", "success");

        // Update frontend state
        setFilters((prev) => prev.filter((id) => !filters.includes(id)));
        setAvailableFilters((prev) =>
          prev.filter((filter) => !filters.includes(filter._id))
        );
        if (filters.includes(selectedFilter?._id)) {
          setSelectedFilter(null);
        }
      } else {
        showToast(message || "Failed to remove filters.", "error");
      }
    } catch (error) {
      const msg =
        error?.response?.data?.message || "Unexpected error occurred while removing filter!";
      showToast(msg, "error");
    }
  };

  const applyFilters = async () => {
    if (filters.length === 0) {
      showToast("Please select at least one filter!", "warning");
      return;
    }

    setLoading(true);
    showToast("Applying filters...", "info");

    try {
      const response = await axios.post(`${host}apply-filters`, { filterIds: filters });
      const { status, message, data } = response.data;

      if (status !== "success" || !data) {
        showToast(message || "Invalid response from server!", "error");
        return;
      }

      setFilteredStocks(data.passed_stocks || []);
      setUnfilteredStocks(data.failed_stocks || []);

      showToast(message || "Filters applied successfully!", "success");
    } catch (error) {
      setFilteredStocks([]);
      setUnfilteredStocks([]);
      const msg =
        error?.response?.data?.message || "Unexpected error occurred while applying filters!";
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };


  return (
    <>
      <div className="min-h-screen bg-gray-50 p-4 md:p-6 grid grid-cols-1 md:grid-cols-2 grid-rows-[auto_auto_auto_auto] md:grid-rows-[1fr_1fr] gap-4 md:gap-6 overflow-auto">
        {/* 🔹 Back to Dashboard */}
        <div className="absolute top-2 left-4 z-50">
          <button
            onClick={() => navigate("/dashboard")}
            className="text-blue-600 hover:text-blue-800 flex items-center space-x-1"
          >
            <ArrowLeft size={18} />
            <span className="text-sm md:text-base">Back to Dashboard</span>
          </button>
        </div>

        {/* 🔄 Loading Overlay */}
        {loading && (
          <div className="absolute inset-0 bg-gray-900 bg-opacity-50 flex items-center justify-center z-50">
            <div className="flex items-center space-x-2 text-white text-lg">
              <Loader className="animate-spin h-6 w-6" />
              <span>Applying filters, please wait...</span>
            </div>
          </div>
        )}

        {/* Available Filters */}
        <div className="bg-white rounded-lg shadow flex flex-col w-full h-[400px] overflow-hidden">
          <div className="px-4 py-3 border-b">
            <h2 className="text-lg md:text-xl font-semibold flex items-center">
              <Filter className="mr-2 h-5 w-5" />
              Available Filters
            </h2>
          </div>
          <div className="p-3 space-y-2 flex-1 overflow-auto">
            {availableFilters.length > 0 ? (
              availableFilters.map((filter) => (
                <div
                  key={filter._id}
                  className="flex items-center p-2 rounded-md hover:bg-gray-50 cursor-pointer"
                  onClick={() => handleFilterToggle(filter._id, filter.function_code)}
                >
                  <div
                    className={`w-5 h-5 border rounded-md mr-3 flex items-center justify-center ${
                      filters.includes(filter._id)
                        ? "bg-blue-500 border-blue-500"
                        : "bg-white border-gray-300"
                    }`}
                  >
                    {filters.includes(filter._id) && <Check className="h-4 w-4 text-white" />}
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
                <h3 className="text-lg md:text-xl font-semibold mb-2">Function Code</h3>
                <pre className="bg-gray-100 p-4 rounded-md whitespace-pre-wrap max-h-60 overflow-auto text-sm">
                  {selectedFilter.function_code}
                </pre>
              </div>
            )}
          </div>
          <div className="p-4 border-t">
            <button
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md flex items-center justify-center"
              onClick={applyFilters}
            >
              <Filter className="mr-2 h-4 w-4" />
              Apply Filters
            </button>
          </div>
        </div>

        {/* Create Filters */}
        <div className="bg-white rounded-lg shadow flex flex-col w-full h-[400px] overflow-hidden">
          <div className="px-4 py-3 border-b">
            <h2 className="text-lg md:text-xl font-semibold flex items-center">
              <Plus className="mr-2 h-5 w-5" />
              Create Filters
            </h2>
          </div>
          <div className="p-3 flex flex-col flex-1 overflow-auto">
            <div className="w-full" style={{ height: "250px" }}>
              <AceEditor
                placeholder="Write your Python code here"
                mode="python"
                theme="github"
                name="pythonEditor"
                onLoad={(editor) => console.log("Editor loaded")}
                onChange={(newCode) => setCodeInput(newCode)}
                fontSize={14}
                showPrintMargin={true}
                showGutter={true}
                highlightActiveLine={true}
                value={codeInput}
                width="100%"
                height="100%"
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
                <Plus className="mr-2 h-4 w-4" />
                Add
              </button>
              <button
                className="w-full sm:w-auto px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-md flex items-center justify-center"
                onClick={handleRemoveFilter}
              >
                <Minus className="mr-2 h-4 w-4" />
                Remove
              </button>
            </div>
          </div>
        </div>

        {/* Filtered Stocks */}
        <div className="bg-white rounded-lg shadow flex flex-col w-full max-h-[300px] overflow-auto">
          <div className="px-4 py-3 border-b">
            <h2 className="text-lg md:text-xl font-semibold flex items-center">
              <Check className="mr-2 h-5 w-5" />
              Filtered Stocks
            </h2>
          </div>
          <div className="p-3">
            <div className="flex flex-wrap gap-2">
              {filteredStocks.map((stock) => (
                <div
                key={stock}
                className="px-3 py-1.5 bg-green-100 rounded-md text-xs break-words whitespace-normal leading-tight text-center"
              >
                {stock}
              </div>             
              ))}
            </div>
          </div>
        </div>

        {/* Unfiltered Stocks */}
        <div className="bg-white rounded-lg shadow flex flex-col w-full max-h-[300px] overflow-auto">
          <div className="px-4 py-3 border-b">
            <h2 className="text-lg md:text-xl font-semibold flex items-center">
              <X className="mr-2 h-5 w-5" />
              Stocks That Do Not Match Filter Criteria
            </h2>
          </div>
          <div className="p-3">
            <div className="flex flex-wrap gap-2">
              {unfilteredStocks.map((stock) => (
                <div
                  key={stock}
                  className="px-3 py-1.5 bg-red-100 rounded-md text-sm max-w-[100px] truncate"
                >
                  {stock}
                </div>
              ))}
            </div>
          </div>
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






function Sidebar({
  onBuy,
  onStartAutoBuy,
  onKillAllOrders,
  onConfigureAutoCancel,
  onSendAlert,
}) {
  return (
    <div className="w-60 bg-white shadow-md h-full p-4 flex flex-col space-y-6">
      <div>
        <h2 className="text-lg font-bold mb-2">Manage Orders</h2>
        <button
          onClick={onBuy}
          className="block w-full text-left px-3 py-2 rounded-md hover:bg-gray-100 text-sm mb-2"
        >
          Buy
        </button>
        <button
          onClick={onStartAutoBuy}
          className="block w-full text-left px-3 py-2 rounded-md hover:bg-gray-100 text-sm"
        >
          Start Auto-Buy
        </button>
      </div>

      <div>
        <h2 className="text-lg font-bold mb-2">Risk Management</h2>
        <button
          onClick={onKillAllOrders}
          className="block w-full text-left px-3 py-2 rounded-md hover:bg-gray-100 text-sm mb-2"
        >
          Kill All Orders
        </button>
        <button
          onClick={onConfigureAutoCancel}
          className="block w-full text-left px-3 py-2 rounded-md hover:bg-gray-100 text-sm"
        >
          Auto-Cancel Trades
        </button>
      </div>

      <div>
        <h2 className="text-lg font-bold mb-2">Alerts</h2>
        <button
          onClick={() => onSendAlert("Test alert via SMS/WhatsApp!")}
          className="block w-full text-left px-3 py-2 rounded-md hover:bg-gray-100 text-sm"
        >
          Send Test Alert
        </button>
      </div>
    </div>
  );
}
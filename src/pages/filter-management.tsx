import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import Editor, { useMonaco } from "@monaco-editor/react";
import { useToast } from "../hooks/useToast";
import { apiRequest } from "../components/lib/queryClient";
import { Plus, Edit, Trash2, Check } from "lucide-react";
import { useAuth } from "../components/features/AuthContext";
import { ApiResponse } from "../components/lib/utils";
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";

// Schemas
const filterSchema = z.object({
  function_code: z.string().min(1, "Code is required"),
  available: z.boolean(),
});
type FilterSchema = z.infer<typeof filterSchema>;

const FilterApiSchema = z.object({
  id: z.string().optional(),
  function_code: z.string(),
  variables: z.array(z.string()),
  function_name: z.string(),
  category: z.enum(["stocks", "crypto"]),
  type: z.enum(["BUY", "SELL","EXIT"]),
  isActive: z.boolean(),
});
type FilterApiSchema = z.infer<typeof FilterApiSchema>;

export default function FilterManagement() {
  const [expandedFilterIds, setExpandedFilterIds] = useState<Set<string>>(new Set());
  const [variableSuggestions, setVariableSuggestions] = useState<string[]>([]);
  const [codeInput, setCodeInput] = useState<string>("");
  const [editingFilter, setEditingFilter] = useState<FilterApiSchema | null>(null);
  const [activeTab, setActiveTab] = useState<"BUY" | "SELL" | "EXIT">("BUY");
  const editorRef = useRef<any>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, currentTradingMode } = useAuth();
  const category = currentTradingMode;
  const monaco = useMonaco();


  const { data: variableData } = useQuery({
    queryKey: ["filter-variables"],
    queryFn: async () => {
      const response = await apiRequest<ApiResponse<{ variables: string[] }>>(
        "GET",
        "api/get-filter-variables"
      );
      return response.data?.variables || [];
    }
  });
  useEffect(() => {
    if (variableData) {
      setVariableSuggestions(variableData);
    }
  }, [variableData]);



  // Monaco autocomplete integration
  useEffect(() => {
    if (!monaco || variableSuggestions.length === 0) return;

    const provider = monaco.languages.registerCompletionItemProvider("python", {
      triggerCharacters: [" "],
      provideCompletionItems: (model, position) => {
        const word = model.getWordUntilPosition(position);
        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: word.startColumn,
          endColumn: word.endColumn,
        };

        const suggestions = variableSuggestions.map((variable) => ({
          label: variable,
          kind: monaco.languages.CompletionItemKind.Variable,
          insertText: variable,
          range,
          detail: "Suggested variable",
        }));

        return { suggestions };
      },
    });

    return () => provider.dispose();
  }, [monaco, variableSuggestions]);

  const handleEditorDidMount = (editor: any) => {
    editorRef.current = editor;
  };

  // Fetch existing filters
  const { data: filters, isLoading } = useQuery<FilterApiSchema[]>({
    queryKey: ["api/filters", currentTradingMode],
    queryFn: async () => {
      const params = new URLSearchParams({ category: currentTradingMode, code: "1" });
      const res = await apiRequest<ApiResponse<FilterApiSchema[]>>("GET", `api/filters?${params}`);
      return res.data;
    },
    enabled: !!currentTradingMode,
  });


  const extractVariablesFromFunctionCode = (code: string, currentFunctionName: string) => {
    const noStrings = code.replace(/("""[\s\S]*?"""|'''[\s\S]*?'''|(["']))(?:(?!\2)[^\\]|\\.)*?\2/g, "");
    const tokens = noStrings.split(/[^A-Za-z0-9_]+/).filter(token => /^[A-Za-z_][A-Za-z0-9_]*$/.test(token));
    const reserved = new Set([
      "def", "if", "else", "return", "and", "or", "not", "True", "False", "None", "is", "in",
      "abs", "min", "max", "len", "sum", "range", "int", "float", "str", "bool", "list", "dict",
      "set", "tuple", "type", "enumerate", "zip", "map", "filter", "all", "any", "sorted", "reversed",
    ]);
    return [...new Set(tokens.filter(t => !reserved.has(t) && t !== currentFunctionName))];
  };

  // Create filter
  const { mutate: createFilter, isPending: isCreating } = useMutation({
    mutationFn: async ({ function_code }: { function_code: string }) => {
      const func_name = function_code.match(/def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/)?.[1] || "unknown_func";
      const variables = extractVariablesFromFunctionCode(function_code, func_name);
      const payload = { function_code, function_name: func_name, variables, category, isActive: true };
      return apiRequest("POST", "api/filters", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api/filters"] });
      toast({ title: "Success", description: "Filter created successfully" });
      setCodeInput("");
    },
    onError: (error: any) => {
      if (error?.type !== "cancelation") {
        toast({ title: "Error", description: error?.message || "Something went wrong", variant: "destructive" });
      }
    }
  });

  // Update filter
  const { mutate: updateFilter, isPending: isUpdating } = useMutation({
    mutationFn: async ({ id, function_code }: { id: string; function_code: string }) => {
      const func_name = function_code.match(/def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/)?.[1] || "unknown_func";
      const variables = extractVariablesFromFunctionCode(function_code, func_name);
      const payload = { _id: id, function_code, function_name: func_name, variables, category, isActive: true };
      return apiRequest("PUT", "api/filters", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api/filters"] });
      setEditingFilter(null);
      setCodeInput("");
      toast({ title: "Success", description: "Filter updated successfully" });
    },
    onError: (error: any) => {
      if (error?.type !== "cancelation") {
        toast({ title: "Error", description: error?.message || "Something went wrong", variant: "destructive" });
      }
    }
  });

  // Delete filter
  const { mutate: deleteFilter, isPending: isDeleting } = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `api/filters/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api/filters"] });
      toast({ title: "Success", description: "Filter deleted successfully" });
    },
    onError: (error: any) => {
      if (error?.type !== "cancelation") {
        toast({ title: "Error", description: error?.message || "Something went wrong", variant: "destructive" });
      }
    }
  });



  const onSubmit = () => {
    const func_name = codeInput.match(/def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/)?.[1] || "unknown_func";
    const variables = extractVariablesFromFunctionCode(codeInput, func_name);

    if (editingFilter?.id) {
      updateFilter({ id: editingFilter.id, function_code: codeInput });
    } else {
      createFilter({ function_code: codeInput });
    }
  };

  const handleEdit = (filter: FilterApiSchema) => {
    setEditingFilter(filter);
    setCodeInput(filter.function_code);
    formRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const toggleExpand = (id: string) => {
    setExpandedFilterIds(prev => {
      const newSet = new Set(prev);
      newSet.has(id) ? newSet.delete(id) : newSet.add(id);
      return newSet;
    });
  };

  if (user?.role !== "admin") {
    return (
      <Card>
        <CardContent className="pt-6 text-center text-gray-500">
          Admin access required for filter management.
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return <div className="p-4 text-gray-500">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Create/Edit Form */}
      <Card ref={formRef}>
        <CardContent className="pt-4 space-y-4">
          <h3 className="text-lg font-semibold">{editingFilter ? "Edit Filter" : "Create New Filter"}</h3>

          <div className="w-full space-y-2">
            <label className="text-sm font-medium text-gray-700">Filter Code</label>
            <div className="w-full h-[400px] border rounded-md overflow-hidden">
              <Editor
                height="100%"
                // defaultLanguage="python"
                language="python"
                theme="light"
                value={codeInput}
                onChange={(value) => setCodeInput(value || "")}
                onMount={handleEditorDidMount}
                options={{
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  fontSize: 14,
                  wordWrap: "on",
                  automaticLayout: true,
                }}
              />
            </div>
          </div>

          <div className="flex justify-end space-x-2">
            {editingFilter && (
              <Button variant="outline" onClick={() => {
                setEditingFilter(null);
                setCodeInput("");
              }}>
                Cancel
              </Button>
            )}
            <Button onClick={onSubmit} disabled={isCreating || isUpdating || !codeInput}>
              {editingFilter ? (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  Update Filter
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Filter
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Filter List */}
      <div className="space-y-4">
  <h3 className="text-lg font-semibold">Existing Filters</h3>
  
  {/* Tabs */}
  <div className="flex gap-2 border-b overflow-x-auto">
    {["BUY", "SELL", "EXIT"].map((tab) => {
      const count = filters?.filter(f => f.type === tab).length || 0;
      return (
        <button
          key={tab}
          onClick={() => setActiveTab(tab as "BUY" | "SELL" | "EXIT")}
          className={`px-4 py-2 font-medium whitespace-nowrap transition-colors ${
            activeTab === tab
              ? "border-b-2 border-blue-500 text-blue-600"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          {tab}
          {count > 0 && (
            <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-gray-200">
              {count}
            </span>
          )}
        </button>
      );
    })}
  </div>

  {/* Filtered Content */}
  <div className="space-y-3">
    {(() => {
      const filteredItems = filters
        ?.filter(f => f.type === activeTab)
        .sort((a, b) => a.function_name.localeCompare(b.function_name)) || [];

      if (filteredItems.length === 0) {
        return (
          <p className="text-gray-500 text-center py-8">
            No {activeTab} filters created yet.
          </p>
        );
      }

      return filteredItems.map(filter => (
        <Card key={filter.id}>
          <CardContent className="pt-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div
                onClick={() => toggleExpand(filter.id!)}
                className="cursor-pointer space-y-2 flex-1 min-w-0"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-medium truncate">{filter.function_name}</h4>
                  <Badge variant="secondary" className="shrink-0">
                    {filter.category}
                  </Badge>
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleEdit(filter)}
                  className="h-8 w-8 p-0"
                >
                  <Edit className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteFilter(filter.id!)}
                  disabled={isDeleting}
                  className="h-8 w-8 p-0"
                >
                  <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
              </div>
            </div>
            {expandedFilterIds.has(filter.id!) && (
              <div className="bg-gray-100 p-3 rounded text-sm font-mono whitespace-pre-wrap overflow-x-auto">
                {filter.function_code}
              </div>
            )}
          </CardContent>
        </Card>
      ));
    })()}
  </div>
</div>
    </div>
  );
}

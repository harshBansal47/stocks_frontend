import { FilterConfigFormData, StrategyFormData } from "@/pages/AutoTrade";
import { Bucket } from "@/pages/bucket-management";
import { FilterApiSchema } from "@/pages/manual-testing";
import { OrderSettingsFormData } from "@/pages/order-settings";
import { FieldArrayWithId, UseFieldArrayAppend, UseFieldArrayRemove, UseFormReturn } from "react-hook-form";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "./ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Checkbox } from "./ui/checkbox";
import { Button } from "./ui/button";
import { timeOptions } from "../utilities/util";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Check } from "lucide-react";

type FilterConfigurationFormProps = {
  form: UseFormReturn<StrategyFormData>;
  fields: FieldArrayWithId<StrategyFormData, "filterConfigs">[];
  append: UseFieldArrayAppend<StrategyFormData, "filterConfigs">;
  remove: UseFieldArrayRemove;
  buckets?: Bucket[];
  orderSettings?: OrderSettingsFormData[];
  filters?: FilterApiSchema[];
};

function FilterConfigurationForm({
  form,
  fields,
  append,
  remove,
  buckets,
  orderSettings,
  filters,
}: FilterConfigurationFormProps) {
  return (
    <div className="space-y-2">
      {fields.map((field, index) => {
        const fieldName = (name: keyof FilterConfigFormData) =>
          `filterConfigs.${index}.${name}` as const;

        return (

          <div
            key={field.id}
            className="grid grid-cols-1 md:grid-cols-[1.2fr_1.8fr_1.2fr_0.8fr_1.8fr_auto] items-center gap-3 p-3 border rounded-lg bg-gray-50"
          >
            {/* Filter ID */}
            <FormField
              control={form.control}
              name={fieldName("filterId")}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Filter</FormLabel>
                  <FormControl>
                    <Select value={String(field.value)} onValueChange={field.onChange}>
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder="Select a filter" />
                      </SelectTrigger>
                      <SelectContent>
                        {["BUY", "SELL", "EXIT"].map((type) => {
                          const typeFilters = filters?.filter(f => f.type === type) || [];

                          if (typeFilters.length === 0) return null;

                          return (
                            <div key={type}>
                              <div className="px-2 py-1.5 text-xs font-semibold text-gray-500 bg-gray-50">
                                {type} Filters
                              </div>
                              {typeFilters
                                .sort((a, b) => a.function_name.localeCompare(b.function_name))
                                .map((filter) => (
                                  <SelectItem
                                    key={filter.id ?? ""}
                                    value={filter.id ?? ""}
                                    className="pl-6"
                                  >
                                    <div className="flex items-center gap-2">
                                      <span>{filter.function_name}</span>
                                      <span className="text-xs text-gray-500">
                                        ({filter.category})
                                      </span>
                                    </div>
                                  </SelectItem>
                                ))}
                            </div>
                          );
                        })}
                        {!filters || filters.length === 0 ? (
                          <div className="px-2 py-6 text-center text-sm text-gray-500">
                            No filters available
                          </div>
                        ) : null}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Buckets */}
            <FormField
              control={form.control}
              name={fieldName("bucketIds")}
              render={({ field }) => {
                const allBucketIds = buckets?.map(b => b._id) ?? [];
                const selectedBuckets = (field.value as string[]) || [];
                const isAllSelected =
                  allBucketIds.length > 0 &&
                  allBucketIds.every(id => selectedBuckets.includes(id));
                

                return (
                  <FormItem>
                    <FormLabel className="text-xs">Buckets</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-between h-9 bg-white border border-gray-200 hover:border-purple-300 rounded-lg"
                        >
                          <span className="text-left text-xs truncate">
                            {selectedBuckets.length === 0
                              ? "Select Buckets"
                              : selectedBuckets.length === buckets?.length
                                ? "All Buckets"
                                : buckets
                                  ?.filter(b => selectedBuckets.includes(b._id))
                                  .map(b => b.name)
                                  .join(", ")}
                          </span>
                          <Check className="ml-2 h-4 w-4 opacity-50" />
                        </Button>
                      </PopoverTrigger>

                      <PopoverContent className="w-full p-3 max-h-72 overflow-y-auto bg-white rounded-xl shadow-xl border-0">
                        <div className="flex justify-between mb-2">
                          <Button
  variant="ghost"
  size="sm"
  className="text-xs"
  onClick={() =>
    field.onChange(isAllSelected ? [] : allBucketIds)
  }
>
  {isAllSelected ? "Clear All" : "Select All"}
</Button>
                        </div>

                        <div className="space-y-2">
                          {buckets?.map((bucket) => {
                            const checked = selectedBuckets.includes(bucket._id);

                            return (
                              <div
                                key={bucket._id}
                                className="flex items-center space-x-3 p-2 rounded-lg hover:bg-purple-50 cursor-pointer border border-transparent hover:border-purple-200 transition-all"
                                onClick={() => {
                                  field.onChange(
                                    checked
                                      ? selectedBuckets.filter(id => id !== bucket._id)
                                      : [...selectedBuckets, bucket._id]
                                  );
                                }}
                              >
                                <Checkbox
                                  checked={checked}
                                  onCheckedChange={() => { }}
                                  className="data-[state=checked]:bg-purple-500 data-[state=checked]:border-purple-500"
                                />
                                <span className="font-medium text-gray-700 text-xs">
                                  {bucket.name}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                );
              }}
            />

            {/* Order Setting */}
            <FormField
              control={form.control}
              name={fieldName("orderSettingId")}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Order Settings </FormLabel>
                  <FormControl>
                    <Select value={String(field.value)} onValueChange={field.onChange}>
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder="Order" />
                      </SelectTrigger>
                      <SelectContent>
                        {orderSettings?.map((o) => (
                          <SelectItem key={o.id} value={o.id ?? ""}>
                            {o.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Time */}
            <FormField
              control={form.control}
              name={fieldName("timeInMinutes")}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Time</FormLabel>
                  <Select
                    onValueChange={(value) => field.onChange(parseInt(value))}
                    value={field.value?.toString()}
                  >
                    <FormControl>
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder="Minutes" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {timeOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value.toString()}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Exit Filters */}
            <FormField
              control={form.control}
              name={fieldName("exitFilterIds")}
              render={({ field }) => {
                const selectedExitFilters = (field.value as string[]) || [];

                return (
                  <FormItem>
                    <FormLabel className="text-xs">Exit Filters</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-between h-9 bg-white border border-gray-200 hover:border-purple-300 rounded-lg"
                        >
                          <span className="text-left text-xs truncate">
                            {selectedExitFilters.length > 0
                              ? filters?.filter(f => f.type == "EXIT")
                                ?.filter((f) => selectedExitFilters.includes(f.id ?? ""))
                                .map((f) => f.function_name)
                                .join(", ") || "Select Exit Filters"
                              : "Select Exit Filters"}
                          </span>
                          <Check className="ml-2 h-4 w-4 opacity-50" />
                        </Button>
                      </PopoverTrigger>

                      <PopoverContent className="w-full p-3 max-h-72 overflow-y-auto bg-white rounded-xl shadow-xl border-0">
                        <div className="space-y-2">
                          {filters?.filter(f => f.type == "EXIT")?.map((filter) => {
                            const checked = selectedExitFilters.includes(filter.id ?? "");
                            return (
                              <div
                                key={filter.id}
                                className="flex items-center space-x-3 p-2 rounded-lg hover:bg-purple-50 cursor-pointer border border-transparent hover:border-purple-200 transition-all"
                                onClick={() => {
                                  if (checked) {
                                    field.onChange(selectedExitFilters.filter((id) => id !== filter.id));
                                  } else {
                                    field.onChange([...selectedExitFilters, filter.id ?? ""]);
                                  }
                                }}
                              >
                                <Checkbox
                                  checked={checked}
                                  className="data-[state=checked]:bg-purple-500 data-[state=checked]:border-purple-500"
                                />
                                <span className="font-medium text-gray-700 text-xs">{filter.function_name}</span>
                              </div>
                            );
                          })}
                        </div>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                );
              }}
            />

            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="md:w-8 md:h-8 w-full flex items-center justify-center text-xs md:text-base"
              onClick={() => remove(index)}
            >
              <span className="hidden md:inline">✕</span>
              <span className="md:hidden text-xs font-medium">Remove</span>
            </Button>

          </div>
        );
      })}

      <Button
        type="button"
        size="sm"
        onClick={() =>
          append({
            filterId: "",
            bucketIds: [],
            timeInMinutes: 60,
            orderSettingId: "",
            exitFilterIds: [],
          })
        }
        className="w-full"
      >
        + Add Filter
      </Button>
    </div>
  );
}

export default FilterConfigurationForm;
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
            className="grid grid-cols-1 md:grid-cols-5 items-center gap-3 p-3 border rounded-lg bg-gray-50"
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
                        <SelectValue placeholder="Filter" />
                      </SelectTrigger>
                      <SelectContent>
                        {filters?.map((filter) => (
                          <SelectItem key={filter.id ?? ""} value={filter.id ?? ""}>
                            {filter.function_name}
                          </SelectItem>
                        ))}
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
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Buckets</FormLabel>
                  <div className="flex flex-wrap gap-1">
                    {buckets?.map((bucket) => (
                      <label key={bucket._id} className="flex items-center gap-1 text-xs">
                        <Checkbox
                          checked={(field.value as string[]).includes(bucket._id)}
                          onCheckedChange={(checked) => {
                            const value = field.value as string[];
                            if (checked) {
                              field.onChange([...value, bucket._id]);
                            } else {
                              field.onChange(value.filter((id) => id !== bucket._id));
                            }
                          }}
                        />
                        {bucket.name}
                      </label>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Order Setting */}
            <FormField
              control={form.control}
              name={fieldName("orderSettingId")}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Order</FormLabel>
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
                    value={field.value.toString()}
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

            {/* AutoCutoff + Remove */}
            <div className="flex items-center justify-between gap-2">
              <FormField
                control={form.control}
                name={fieldName("autoCutoffEnabled")}
                render={({ field }) => (
                  <label className="flex items-center gap-1 text-xs">
                    <Checkbox
                      checked={field.value as boolean}
                      onCheckedChange={field.onChange}
                    />
                    AutoCutoff
                  </label>
                )}
              />
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => remove(index)}
              >
                ✕
              </Button>
            </div>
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
            autoCutoffEnabled: false,
            orderSettingId: "",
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
import { StrategyFormData, strategySchema } from "../pages/AutoTrade";
import { Bucket } from "@/pages/bucket-management";
import { FilterApiSchema } from "@/pages/manual-testing";
import { OrderSettingsFormData } from "@/pages/order-settings";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm, UseFormReturn } from "react-hook-form";
import { Card, CardContent } from "./ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "./ui/form";
import { Button } from "./ui/button";
import { Save } from "lucide-react";
import FilterConfigurationForm from "./FilterConfigFormAutoTrade";
import { Checkbox } from "./ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { useEffect } from "react";

type EditableStrategyProps = {
  strategy: StrategyFormData;
  onSave: (strategyId: string, data: StrategyFormData) => void;
  onCancel: (strategyId: string) => void;
  buckets?: Bucket[];
  orderSettings?: OrderSettingsFormData[];
  filters?: FilterApiSchema[];
  saveStrategyMutation: any;
};
type EditStrategyCardProps = {
  strategy: StrategyFormData;
  editForm: UseFormReturn<StrategyFormData>;
  onSubmit: (strategyId: string, data: StrategyFormData) => void;
  onCancel: (strategyId: string) => void;
  buckets?: Bucket[];
  orderSettings?: OrderSettingsFormData[];
  filters?: FilterApiSchema[];
  saveStrategyMutation: any;
};
export default function EditableStrategy({
  strategy,
  onSave,
  onCancel,
  buckets,
  orderSettings,
  filters,
  saveStrategyMutation
}: EditableStrategyProps) {
  const editForm = useForm<StrategyFormData>({
    resolver: zodResolver(strategySchema),
    defaultValues: strategy,
  });

  const { fields, append, remove } = useFieldArray({
    control: editForm.control,
    name: "filterConfigs"
  });

  return (
    <EditStrategyCard
      strategy={strategy}
      editForm={editForm}
      onSubmit={onSave}
      onCancel={onCancel}
      buckets={buckets}
      orderSettings={orderSettings}
      filters={filters}
      saveStrategyMutation={saveStrategyMutation}
    />
  );
}


function EditStrategyCard({
  strategy,
  editForm,
  onSubmit,
  onCancel,
  buckets,
  orderSettings,
  filters,
  saveStrategyMutation,
}: EditStrategyCardProps) {
  const { fields, append, remove } = useFieldArray({
    control: editForm.control,
    name: "filterConfigs"
  });

  useEffect(() => {
    console.log("❗ Form errors updated:", editForm.formState.errors);
  }, [editForm.formState.errors]);

  return (
    <Card className="shadow-lg border-l-4 border-l-blue-500">
      <CardContent className="p-6">
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Edit Strategy</h3>
        </div>

        <Form {...editForm}>
          <form
            onSubmit={editForm.handleSubmit((data) => {
              if (onSubmit) {
                onSubmit(strategy._id!, data);
              } else {
                console.error('❌ onSubmit function is undefined');
              }
            })}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={editForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-medium">Strategy Name</FormLabel>
                    <FormControl>
                      <input
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g., Crypto Momentum Strategy"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="refreshInterval"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-medium">Refresh Interval</FormLabel>
                    <Select
                      value={field.value?.toString()}
                      onValueChange={(val) => {
                        // Handle conversion safely
                        const numValue = val ? parseInt(val) : undefined;
                        field.onChange(numValue);
                      }}
                    >
                      <FormControl>
                        <SelectTrigger className="h-12">
                          <SelectValue placeholder="Choose refresh interval" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="15">15 seconds</SelectItem>
                        <SelectItem value="30">30 seconds</SelectItem>
                        <SelectItem value="60">1 minute</SelectItem>
                        <SelectItem value="300">5 minutes</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control} // or editForm.control for edit
                name="tradingEnabled"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center space-x-3 mt-4">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <FormLabel className="font-normal">Enable Trading</FormLabel>
                    <FormMessage />
                  </FormItem>
                )}
              />


              <FormField
                      control={editForm.control} // or editForm.control for edit
                      name="trailingEnabled"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center space-x-3 mt-4">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="font-normal">Enable Traling</FormLabel>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

            </div>
            <FormField
              control={editForm.control}
              name="autoCutoffEnabled"
              render={({ field }) => (
                <label className="flex flex-row items-center space-x-3 mt-4">
                  <Checkbox
                    checked={field.value as boolean}
                    onCheckedChange={field.onChange}
                  />
                  <FormLabel className="font-normal">Auto Cutoff</FormLabel>
                  <FormMessage />
                </label>
              )}
            />

            <FilterConfigurationForm
              form={editForm}
              fields={fields}
              append={append}
              remove={remove}
              buckets={buckets}
              orderSettings={orderSettings}
              filters={filters}
            />

            <div className="flex gap-3 pt-4">
              <Button
                type="submit"
                disabled={saveStrategyMutation.isPending}
                className="bg-green-600 hover:bg-green-700 flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                Update Strategy
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => onCancel(strategy._id!)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
import React from "react";

interface Filter {
  function_name: string;
  // Add other properties if needed
}

interface DeleteFilterModalProps {
  filters: Filter[]; // More specific than `any`
  onConfirm: () => void;
  onCancel: () => void;
}

const DeleteFilterModal: React.FC<DeleteFilterModalProps> = ({
  filters,
  onConfirm,
  onCancel,
}) => {
  const filterNames = Array.isArray(filters)
    ? filters.map((filter) => filter.function_name).join(" & ")
    : "";

    console.log(filters)
  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-md shadow-md w-[90%] max-w-sm">
        <h3 className="text-lg font-semibold mb-4">Delete Filter</h3>
        <p className="mb-4 text-sm text-gray-700">
          Are you sure you want to delete the filter
          <strong> {filterNames}</strong>?
        </p>
        <div className="flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteFilterModal;

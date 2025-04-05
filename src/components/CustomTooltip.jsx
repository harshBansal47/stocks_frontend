// CustomTooltip.jsx
import { useState } from "react";

export const CustomTooltip = ({ children, content }) => {
  const [visible, setVisible] = useState(false);

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      {children}
      {visible && (
        <div className="absolute z-50 top-full mt-2 w-64 p-2 bg-white shadow-lg rounded-md border text-xs max-h-60 overflow-auto whitespace-pre-wrap">
          {content}
        </div>
      )}
    </div>
  );
};

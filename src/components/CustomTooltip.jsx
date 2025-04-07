import { useState, useRef, useEffect } from "react";

export const CustomTooltip = ({ children, content }) => {
  const [visible, setVisible] = useState(false);
  const [placement, setPlacement] = useState("top");
  const tooltipRef = useRef(null);
  const wrapperRef = useRef(null);

  const updatePlacement = () => {
    const tooltip = tooltipRef.current;
    const wrapper = wrapperRef.current;
    if (!tooltip || !wrapper) return;

    const wrapperRect = wrapper.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    const spacing = 12;

    let newPlacement = "top";

    const tooCloseLeft = wrapperRect.left < tooltipRect.width / 2 + spacing;
    const tooCloseRight =
      wrapperRect.right + tooltipRect.width / 2 > window.innerWidth - spacing;
    const tooCloseBottom =
      wrapperRect.bottom + tooltipRect.height + spacing > window.innerHeight;

    if (tooCloseLeft) newPlacement = "right";
    if (tooCloseRight) newPlacement = "left";
    if (tooCloseBottom) newPlacement = "top";
    if (!tooCloseBottom && wrapperRect.top < tooltipRect.height + spacing) {
      newPlacement = "bottom";
    }

    setPlacement(newPlacement);
  };

  useEffect(() => {
    if (visible) {
      requestAnimationFrame(updatePlacement);
    }
  }, [visible]);

  const getPlacementClass = () => {
    switch (placement) {
      case "top":
        return "bottom-full mb-2 left-1/2 -translate-x-1/2";
      case "bottom":
        return "top-full mt-2 left-1/2 -translate-x-1/2";
      case "left":
        return "right-full mr-2 top-1/2 -translate-y-1/2";
      case "right":
        return "left-full ml-2 top-1/2 -translate-y-1/2";
      default:
        return "top-full mt-2 left-1/2 -translate-x-1/2";
    }
  };

  return (
    <div
      ref={wrapperRef}
      className="relative inline-block"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
      tabIndex={0}
    >
      {children}

      {visible && (
        <div
          ref={tooltipRef}
          className={`absolute z-[9999] px-3 py-2 text-xs text-gray-800 bg-white border border-gray-200 rounded-md shadow-xl max-w-[280px] max-h-60 overflow-auto whitespace-pre-wrap transition-opacity duration-200 transform ${
            visible
              ? "opacity-100 visible pointer-events-auto"
              : "opacity-0 invisible pointer-events-none"
          } ${getPlacementClass()}`}
          role="tooltip"
        >
          {content}
        </div>
      )}
    </div>
  );
};

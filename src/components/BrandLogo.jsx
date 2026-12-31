import React from "react";
import { useTheme } from "../contexts/ThemeContext";

/**
 * NoteMaster "Minimal Open Wiki Book" Brand Logo (Option 4)
 * Razor-sharp vector mark that adapts seamlessly between Light & Dark themes.
 */
export default function BrandLogo({ size = 28, className = "" }) {
  const { isDark } = useTheme();

  // Outer wing pages (deeper Atlassian Blue) & inner raised pages (brighter sky blue)
  const outerColor = isDark ? "#2684FF" : "#0C66E4";
  const innerLeft = isDark ? "#579DFF" : "#388BFF";
  const innerRight = isDark ? "#85B8FF" : "#579DFF";
  const sparkColor = isDark ? "#85B8FF" : "#0C66E4";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`flex-shrink-0 ${className}`}
      role="img"
      aria-label="NoteMaster"
    >
      {/* Center spark (4-point geometric star) */}
      <path
        d="M32 6L33.9 11.4L39.3 13.3L33.9 15.2L32 20.6L30.1 15.2L24.7 13.3L30.1 11.4L32 6Z"
        fill={sparkColor}
      />

      {/* Outer left angled cover/page */}
      <path
        d="M8 22.5C8 21.1 9.4 20.2 10.6 20.8L30 29.8V53.5L9.8 45.6C8.7 45.2 8 44.1 8 42.9V22.5Z"
        fill={outerColor}
      />

      {/* Outer right angled cover/page */}
      <path
        d="M56 22.5C56 21.1 54.6 20.2 53.4 20.8L34 29.8V53.5L54.2 45.6C55.3 45.2 56 44.1 56 42.9V22.5Z"
        fill={outerColor}
      />

      {/* Inner raised left page */}
      <path
        d="M14.5 18.8C14.5 17.5 15.8 16.6 17 17.2L30.4 26.2V51.8L16.2 43.2C15.1 42.6 14.5 41.5 14.5 40.3V18.8Z"
        fill={innerLeft}
      />

      {/* Inner raised right page */}
      <path
        d="M49.5 18.8C49.5 17.5 48.2 16.6 47 17.2L33.6 26.2V51.8L47.8 43.2C48.9 42.6 49.5 41.5 49.5 40.3V18.8Z"
        fill={innerRight}
      />
    </svg>
  );
}

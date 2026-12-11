import { useTranslation } from "react-i18next";
import "@/i18n/config";
import React, { useEffect, useState } from "react";
import { X, Menu } from "lucide-react";

// Main Drawer Component
const Drawer = ({
  isOpen,
  onClose,
  position = "right",
  size = "md",
  title,
  subTitle,
  children,
  showOverlay = true,
  closeOnOverlayClick = true,
  className = "",
}) => {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden"; // Prevent scroll
      setIsVisible(true);
      setTimeout(() => setIsAnimating(true), 10); // Small delay for smooth animation
    } else {
      setIsAnimating(false);
      setTimeout(() => setIsVisible(false), 300); // Wait for animation to complete
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  // Size configurations
  const sizeClasses = {
    sm:
      position === "left" || position === "right"
        ? "w-full md:w-80"
        : "w-full md:h-80",
    md:
      position === "left" || position === "right"
        ? "w-full md:w-96"
        : "w-full md:h-96",
    lg:
      position === "left" || position === "right"
        ? "w-full md:w-120"
        : "w-full md:h-120",
    xl:
      position === "left" || position === "right"
        ? "w-full md:w-160"
        : "w-full md:h-160",
    full:
      position === "left" || position === "right"
        ? "w-full md:w-full"
        : "w-full md:h-full",
  };

  // Position configurations
  const positionClasses = {
    left: "left-0 top-0 h-full",
    right: "right-0 top-0 h-full",
    top: "top-0 left-0 w-full",
    bottom: "bottom-0 left-0 w-full",
  };

  // Transform classes for animations
  const transformClasses = {
    left: isAnimating ? "translate-x-0" : "-translate-x-full",
    right: isAnimating ? "translate-x-0" : "translate-x-full",
    top: isAnimating ? "translate-y-0" : "-translate-y-full",
    bottom: isAnimating ? "translate-y-0" : "translate-y-full",
  };

  if (!isVisible) return null;

  return (
    <>
      {showOverlay && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center transition-all duration-500 ease-out ${
            isAnimating
              ? "flex items-center justify-center bg-black/50 backdrop-blur-xs"
              : "bg-transparent backdrop-blur-0"
          }`}
          onClick={closeOnOverlayClick ? onClose : undefined}
        ></div>
      )}

      <div
        className={`fixed ${positionClasses[position]} ${sizeClasses[size]} 
          bg-white/95 backdrop-blur-xl shadow-2xl border border-white/20
          transform transition-all duration-500 ease-out z-50 
          ${transformClasses[position]} ${className}
          ${isAnimating ? "shadow-2xl shadow-black/20" : "shadow-none"}
          overflow-hidden`}
      >
        {/* Content Container */}
        <div className="relative z-10 flex flex-col h-full">
          {/* Enhanced Header */}
          {(title || onClose) && (
            <div
              className={`flex items-center justify-between p-6 border-b border-white/20 
              bg-linear-to-r from-white/90 to-gray-50/90 backdrop-blur-xl 
              sticky top-0 z-20 shadow-xs transition-all duration-700 transform`}
            >
              {title && (
                <div className="grid items-center space-x-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-1 h-6 bg-brand-500 rounded-full"></div>
                    <h2 className="text-xl font-semibold text-ink-900">
                      {title}
                    </h2>
                  </div>
                  <p className="text-sm text-muted">{subTitle}</p>
                </div>
              )}

              {onClose && (
                <button
                  onClick={onClose}
                  className="group relative p-3 hover:bg-slate-100 rounded-xl transition-all duration-300 
                    border border-transparent 
                    transform hover:scale-105 active:scale-95"
                  aria-label={t("Close", "ปิด")}
                >
                  <X className="relative w-6 h-6 text-ink-300 group-hover:text-ink-500 transition-all duration-300" />
                </button>
              )}
            </div>
          )}

          <div className="relative">
            <div className="relative z-10">
              {React.Children.map(children, (child, index) => (
                <div key={index}>{child}</div>
              ))}
            </div>
          </div>
        </div>

        {/* Floating Close Button (Alternative) */}
        {onClose && (
          <button
            onClick={onClose}
            className={`absolute top-4 ${position === "left" ? "right-4" : "left-4"} 
              w-10 h-10 bg-white/80 backdrop-blur-xl rounded-full shadow-lg 
              flex items-center justify-center transition-all duration-500 transform
              hover:scale-110 hover:shadow-xl hover:bg-white/90
              ${isAnimating ? "translate-y-0 opacity-100" : "-translate-y-8 opacity-0"}
              md:hidden`} // Only show on mobile
            style={{ transitionDelay: "400ms" }}
            aria-label={t("Close", "ปิด")}
          >
            <X className="w-5 h-5 text-ink-500" />
          </button>
        )}
      </div>
    </>
  );
};

// Enhanced Drawer Header Component
const DrawerHeader = ({ children, className = "" }) => (
  <div
    className={`p-6 border-b bg-linear-to-r from-gray-50/80 to-white/80 backdrop-blur-xs ${className}`}
  >
    <div className="relative">
      <div className="absolute -left-2 top-0 w-1 h-full bg-linear-to-b from-brand-500 to-brand-500 rounded-full opacity-30"></div>
      {children}
    </div>
  </div>
);

// Enhanced Drawer Content Component
const DrawerContent = ({ children, className = "" }) => (
  <div className={`p-2 ${className}`}>
    <div className="space-y-6">
      {React.Children.map(children, (child, index) => (
        <div key={index} className="transform transition-all duration-500">
          {child}
        </div>
      ))}
    </div>
  </div>
);

// Enhanced Drawer Footer Component
const DrawerFooter = ({ children, className = "" }) => (
  <div
    className={`p-6 border-t bg-linear-to-r from-white/90 to-gray-50/80 backdrop-blur-xs ${className}`}
  >
    <div className="flex flex-wrap gap-3">
      {React.Children.map(children, (child, index) => (
        <div
          key={index}
          className="transform transition-all duration-300 hover:scale-105"
        >
          {child}
        </div>
      ))}
    </div>
  </div>
);

export { Drawer, DrawerHeader, DrawerContent, DrawerFooter };

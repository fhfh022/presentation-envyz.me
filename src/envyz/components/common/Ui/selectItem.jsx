import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check, Squircle } from "lucide-react";

export default function SelectedItem({
  items,
  label,
  iconLabel,
  iconItem,
  ondataSelect,
}) {
  const { t } = useTranslation();
  const [selectedItem, setSelectedItem] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const handleSelect = (item) => {
    setSelectedItem(item);
    setIsOpen(false);
    if (ondataSelect) {
      ondataSelect(item); // Only call if ondataSelect exists
    } else {
      console.warn("ondataSelect function is not passed from parent");
    }
  };

  const handleClickOutside = (e) => {
    if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
      setIsOpen(false); // Close dropdown if clicked outside
    }
  };

  useEffect(() => {
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div className="w-full flex items-center" ref={dropdownRef}>
      <div className="relative w-full">
        {/* Dropdown Button */}
        <span>{label}</span>
        <div
          onClick={() => setIsOpen(!isOpen)}
          className="w-full border border-gray-300 rounded-lg px-4 py-2 text-base cursor-pointer flex items-center justify-between"
        >
          <div className="flex gap-1 items-center">
            {iconLabel}
            <span>{selectedItem || label}</span>
          </div>
          <ChevronDown className="w-5 h-5 text-gray-600" />
        </div>

        {/* Dropdown List */}
        {isOpen && (
          <div className="absolute w-full border border-gray-300 rounded-lg mt-1 bg-white shadow-lg z-10">
            <ul className="max-h-96 overflow-y-auto">
              {items.map((item, index) => (
                <li
                  key={index}
                  onClick={() => handleSelect(item.name)}
                  className={`p-2 border-b-2 hover:bg-gray-100 cursor-pointer flex gap-4 items-center justify-start`}
                >
                  {selectedItem === item.name ? (
                    <div className="w-4 h-4 bg-primary rounded-md grid items-center justify-center border-2">
                      <Check strokeWidth={4} className="text-white size-3" />
                    </div>
                  ) : (
                    <div className="w-4 h-4 border rounded-md grid items-center justify-center">
                      <Squircle
                        strokeWidth={4}
                        className="text-gray-400 size-3"
                      />
                    </div>
                  )}
                  <div>{iconItem}</div>
                  <span
                    className={`${item.available != null ? "w-52" : "w-full"}`}
                  >
                    {item.name}
                  </span>
                  {item.available != null ? (
                    <span
                      className={`${item.available <= 0 ? "bg-red-500/80" : "bg-secondary"} w-20 flex gap-1 items-center justify-center text-sm text-center text-white  rounded-md`}
                    >
                      {item.available <= 0
                        ? `${t("selectitem_unavailable", "ไม่ว่าง")} 0/${item.available}`
                        : `${t("selectitem_available", "ว่าง")} 0/${item.available}`}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

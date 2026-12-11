import { useTranslation } from "react-i18next";
import "@/i18n/config";
import React, { useState } from "react";
import { ChevronDown, Star, Settings, Users, Mail, Shield } from "lucide-react";

const ModernAccordion = ({ data }) => {
  const { t } = useTranslation();
  const [openItem, setOpenItem] = useState(null);

  const toggleItem = (itemId) => {
    setOpenItem(openItem === itemId ? null : itemId);
  };

  return (
    <>
      <div className="space-y-2">
        {data.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-md overflow-hidden transition-all duration-300"
          >
            <button
              onClick={() => toggleItem(item.id)}
              className="w-full py-2 px-4 text-left flex items-center justify-between hover:bg-linear-to-r hover:from-gray-50 hover:to-white transition-all duration-300 group"
            >
              <div className="flex items-center space-x-4">
                <div
                  className={`p-2 rounded-xl transition-all duration-300 ${
                    openItem === item.id
                      ? "bg-linear-to-r from-blue-500 to-indigo-500 text-white shadow-lg"
                      : "bg-gray-100 text-gray-600 group-hover:bg-blue-100 group-hover:text-blue-600"
                  }`}
                />
                <div>
                  <h3
                    className={`text-md font-medium transition-colors duration-300 ${
                      openItem === item.id
                        ? "text-blue-600"
                        : "text-gray-500 group-hover:text-blue-600"
                    }`}
                  >
                    {item.title}
                  </h3>
                  {/* <p className="text-gray-500 text-sm mt-1">{item.subtitle}</p> */}
                </div>
              </div>

              <ChevronDown
                className={`w-6 h-6 transition-all duration-300 ${
                  openItem === item.id
                    ? "rotate-180 text-blue-600"
                    : "text-gray-400 group-hover:text-blue-600"
                }`}
              />
            </button>

            <div
              className={`transition-all duration-500 ease-in-out overflow-hidden ${
                openItem === item.id
                  ? "max-h-96 opacity-100"
                  : "max-h-0 opacity-0"
              }`}
            >
              <div className="pb-6">
                <div className="pl-0">
                  <div className="bg-linear-to-r  from-gray-50  to-white rounded-xs p-5">
                    {item.features && item.features.length > 0 ? (
                      <ul className="list-disc pl-5 space-y-1">
                        {item.features.map((feature, index) => (
                          <li key={index}>{feature}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-gray-400">{t("accordion_no_details", "ไม่มีรายละเอียดสินค้า")}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
};

export default ModernAccordion;

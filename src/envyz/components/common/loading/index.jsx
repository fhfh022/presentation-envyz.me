import { useTranslation } from "react-i18next";
import "@/i18n/config";
import React, { useEffect, useState } from "react";
const LoadingPage = ({}) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  if (!loading) return null;

  return (
    // <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
    //   <div className="p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg flex flex-col items-center">
    //     <div className="w-12 h-12 border-4 border-teal-500 dark:border-teal-400 border-t-transparent rounded-full animate-spin" />
    //     <p className="mt-4 text-gray-700 dark:text-gray-300">กำลังโหลดข้อมูล</p>
    //   </div>
    // </div>

    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70">
      <div className="p-6 bg-transparent flex flex-col items-center">
        <div className="text-center">
          <div className="space-y-2">
            {/* Medical icons animation */}
            <div className="flex justify-center space-x-4 mt-1">
              <div
                className="w-5 h-5 animate-bounce"
                style={{ animationDelay: "0s" }}
              >
                <div className="w-full h-full bg-teal-500 rounded-full flex items-center justify-center">
                  <div className="w-1 h-3 bg-white rounded-xs"></div>
                  <div className="w-3 h-1 bg-white rounded-xs absolute"></div>
                </div>
              </div>
              <div
                className="w-5 h-5 animate-bounce"
                style={{ animationDelay: "0.2s" }}
              >
                <div className="w-full h-full bg-emerald-500 rounded-full flex items-center justify-center">
                  <div className="w-1 h-3 bg-white rounded-xs"></div>
                  <div className="w-3 h-1 bg-white rounded-xs absolute"></div>
                </div>
              </div>
              <div
                className="w-5 h-5 animate-bounce"
                style={{ animationDelay: "0.4s" }}
              >
                <div className="w-full h-full bg-green-500 rounded-full flex items-center justify-center">
                  <div className="w-1 h-3 bg-white rounded-xs"></div>
                  <div className="w-3 h-1 bg-white rounded-xs absolute"></div>
                </div>
              </div>
            </div>
            <p className="text-white animate-pulse">{t("auth_please_wait", "กรุณารอสักครู่...")}</p>
          </div>

          <div className="w-64 mx-auto mt-4">
            <div className="h-1.5 bg-gray-200 rounded-xl overflow-hidden">
              <div className="h-full bg-linear-to-r from-blue-500 via-sky-500 to-teal-500 rounded-md animate-loading-bar"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    // <div className="min-h-screen pl-2 flex items-center justify-center">
    //   <div className="text-center">
    //     <div className="space-y-2">
    //       <div className="flex items-center justify-center gap-1">
    //         <div
    //           className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"
    //           style={{ animationDelay: "0ms" }}
    //         ></div>
    //         <div
    //           className="w-2 h-2 bg-sky-500 rounded-full animate-bounce"
    //           style={{ animationDelay: "150ms" }}
    //         ></div>
    //         <div
    //           className="w-2 h-2 bg-teal-500 rounded-full animate-bounce"
    //           style={{ animationDelay: "300ms" }}
    //         ></div>
    //       </div>
    //       <p className="text-gray-600 animate-pulse">กรุณารอสักครู่...</p>
    //     </div>

    //     {/* Progress bar */}
    //     <div className="w-64 mx-auto mt-8">
    //       <div className="h-1 bg-gray-200 rounded-full overflow-hidden">
    //         <div className="h-full bg-linear-to-r from-blue-500 via-sky-500 to-teal-500 rounded-full animate-loading-bar"></div>
    //       </div>
    //     </div>
    //   </div>
    // </div>
  );
};

export default LoadingPage;

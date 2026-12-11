import { useTranslation } from "react-i18next";
import "@/i18n/config";
import { useState, useEffect } from "react";
import {
  IconCaretLeftFilled,
  IconCaretRightFilled,
  IconX,
} from "@tabler/icons-react"; // หรือ icon ที่คุณใช้

export default function SelectedImagePreviews({
  imagePreviews,
  heightClass = "h-64",
}) {
  const { t } = useTranslation();
  const [selectedImage, setSelectedImage] = useState(imagePreviews[0]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);

  useEffect(() => {
    setSelectedImage(imagePreviews[selectedIndex]);
  }, [selectedIndex, imagePreviews]);

  const goToPrevious = () => {
    if (selectedIndex > 0) setSelectedIndex(selectedIndex - 1);
  };

  const goToNext = () => {
    if (selectedIndex < imagePreviews.length - 1)
      setSelectedIndex(selectedIndex + 1);
  };

  return (
    <>
      <div className="grid gap-2 h-full">
        <div className="relative w-full">
          <img
            onClick={() => setIsZoomed(true)}
            className={`w-full object-cover rounded-sm cursor-zoom-in ${heightClass}`}
            src={selectedImage}
            alt={t("image_preview_selected_alt", "ภาพที่เลือกไว้")}
          />

          {/* ปุ่มเลื่อนบนภาพ */}
          <button
            onClick={goToPrevious}
            disabled={selectedIndex === 0}
            className="absolute top-1/2 left-2 -translate-y-1/2 bg-white/30 hover:bg-white px-2 py-1 rounded-md shadow-sm disabled:opacity-50"
          >
            <IconCaretLeftFilled />
          </button>
          <button
            onClick={goToNext}
            disabled={selectedIndex === imagePreviews.length - 1}
            className="absolute top-1/2 right-2 -translate-y-1/2 bg-white/30 hover:bg-white px-2 py-1 rounded-md shadow-sm disabled:opacity-50"
          >
            <IconCaretRightFilled />
          </button>
        </div>

        {/* Thumbnail */}
        <div className="flex gap-1 overflow-x-auto">
          {imagePreviews.map((img, index) => (
            <img
              key={index}
              src={img}
              onClick={() => {
                setSelectedImage(img);
                setSelectedIndex(index);
              }}
              className={`w-16 h-16 shrink-0 object-cover rounded cursor-pointer border-2 transition-all ${
                selectedImage === img ? "border-primary" : "border-transparent"
              }`}
              alt={t("image_preview_item_alt", { defaultValue: "ภาพตัวอย่างที่ {{n}}", n: index + 1 })}
            />
          ))}
        </div>
      </div>

      {/* ✅ Modal ขยายรูป พร้อมปุ่มเลื่อน */}
      {isZoomed && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex flex-col justify-center items-center z-50 px-4 pb-4">
          <button
            onClick={() => setIsZoomed(false)}
            className="absolute top-4 right-4 text-white text-2xl hover:text-red-400"
          >
            <IconX />
          </button>

          <button
            onClick={goToPrevious}
            disabled={selectedIndex === 0}
            className="absolute top-1/2 left-6 -translate-y-1/2 bg-white/20 hover:bg-white/30 text-white px-2 py-1 rounded-md disabled:opacity-50"
          >
            <IconCaretLeftFilled />
          </button>

          <img
            src={selectedImage}
            alt={t("image_preview_zoomed_alt", "ภาพขยาย")}
            className="w-full h-full md:max-w-[80wh] max-h-[80vh] object-contain rounded-sm shadow-xl cursor-zoom-out"
            onClick={() => setIsZoomed(false)}
          />

          <button
            onClick={goToNext}
            disabled={selectedIndex === imagePreviews.length - 1}
            className="absolute top-1/2 right-6 -translate-y-1/2 bg-white/20 hover:bg-white/30 text-white px-2 py-1 rounded-md disabled:opacity-50"
          >
            <IconCaretRightFilled />
          </button>

          {/* ✅ Thumbnail ใน modal */}
          <div className="mt-4 flex gap-2 overflow-x-auto max-w-full">
            {imagePreviews.map((img, index) => (
              <img
                key={index}
                src={img}
                onClick={() => {
                  setSelectedImage(img);
                  setSelectedIndex(index);
                }}
                className={`h-16 w-16 object-cover rounded cursor-pointer border-2 transition-all ${
                  selectedIndex === index
                    ? "border-primary"
                    : "border-transparent"
                }`}
                alt={t("image_preview_thumb_alt", { defaultValue: "ภาพย่อที่ {{n}}", n: index + 1 })}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

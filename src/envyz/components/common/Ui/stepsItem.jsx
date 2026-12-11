// แถบขั้นตอน (stepper) — steps: [{ label, icon? }] · currentStep = index ขั้นที่กำลังทำ (ก่อนหน้า = เสร็จแล้ว)
import React from "react";
import { Check } from "lucide-react";

const cx = (...c) => c.filter(Boolean).join(" ");

function StepsItem({ steps, currentStep, compact = false, onStepClick, className = "" }) {
  return (
    <ol className={cx("flex w-full items-start", className)}>
      {steps.map((step, index) => {
        const state = index < currentStep ? "done" : index === currentStep ? "current" : "todo";
        const content = (
          <>
            <div className="flex w-full items-center">
              <span
                className={cx(
                  "h-0.5 flex-1 transition-colors duration-500",
                  index === 0 ? "opacity-0" : state === "todo" ? "bg-slate-200" : "bg-brand-500"
                )}
                aria-hidden="true"
              />
              <span
                className={cx(
                  "flex shrink-0 items-center justify-center rounded-full font-semibold transition-colors",
                  compact
                    ? "h-6 w-6 text-[11px] [&>svg]:h-3.5 [&>svg]:w-3.5"
                    : "h-10 w-10 text-sm [&>svg]:h-5 [&>svg]:w-5",
                  state === "done" && "bg-brand-500 text-white",
                  state === "current" && "bg-white text-brand-700 ring-2 ring-brand-500 shadow-sm shadow-brand-500/20",
                  state === "todo" && "bg-slate-100 text-ink-500"
                )}
              >
                {state === "done" ? <Check aria-hidden="true" /> : step.icon ? step.icon : index + 1}
              </span>
              <span
                className={cx(
                  "h-0.5 flex-1 transition-colors duration-500",
                  index === steps.length - 1 ? "opacity-0" : index < currentStep ? "bg-brand-500" : "bg-slate-200"
                )}
                aria-hidden="true"
              />
            </div>
            <span
              className={cx(
                "px-1 leading-tight",
                compact ? "mt-1 text-[11px]" : "mt-2 text-xs sm:text-sm",
                state === "todo" ? "text-ink-500" : "font-medium text-ink-900"
              )}
            >
              {step.label}
            </span>
          </>
        );

        return (
          <li key={index} className="flex min-w-0 flex-1 flex-col items-center text-center" aria-current={state === "current" ? "step" : undefined}>
            {onStepClick ? (
              <button
                type="button"
                onClick={() => onStepClick(index)}
                className="flex w-full flex-col items-center text-center transition active:scale-95"
              >
                {content}
              </button>
            ) : (
              content
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default StepsItem;

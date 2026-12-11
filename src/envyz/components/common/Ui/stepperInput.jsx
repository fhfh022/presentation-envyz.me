import React from "react";
import { Minus, Plus } from "lucide-react";
function StepperInput({ qty, onChangeQty }) {
  const handleChange = (e) => {
    const value = parseInt(e.target.value, 10);
    if (!isNaN(value) && value >= 1) {
      onChangeQty(value);
    }
  };

  const increase = () => onChangeQty(qty + 1);
  const decrease = () => {
    if (qty > 1) onChangeQty(qty - 1);
  };

  return (
    <div className="h-full w-full  flex items-center rounded-md text-[#111C2D99]">
      <button
        type="button"
        onClick={decrease}
        className="bg-primary text-white h-full w-full grid items-center justify-center  rounded-md hover:bg-secondary"
      >
        <Minus />
      </button>
      <input
        type="number"
        value={qty}
        min={1}
        onChange={handleChange}
        className=" w-full min-w-14 text-center text-xl h-full outline-hidden [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />

      <button
        type="button"
        onClick={increase}
        className="bg-primary text-white h-full w-full grid items-center justify-center  rounded-md hover:bg-secondary"
      >
        <Plus />
      </button>
    </div>
  );
}

export default StepperInput;

import { ArrowRight, Globe } from "lucide-react";

const WrapButton = ({ className = "", children, type = "button", onClick }) => {
  return (
    <div className="flex items-center justify-center">
      <button
        type={type}
        onClick={onClick}
        className={`group cursor-pointer border border-[#3B3A3A] bg-black/40 backdrop-blur-md gap-2 h-[64px] flex items-center p-[11px] rounded-full shadow-inner ${className}`}
      >
        <div className="border border-[#3B3A3A] bg-[#ff5722]/80 h-[43px] rounded-full flex items-center justify-center text-white px-4">
          <Globe className="mx-2 animate-spin" />
          <p className="font-medium tracking-tight">
            {children || "Get Started"}
          </p>
        </div>
        <div className="text-[#3b3a3a] group-hover:ml-2 ease-in-out transition-all size-[26px] flex items-center justify-center rounded-full border-2 border-[#3b3a3a]">
          <ArrowRight
            size={18}
            className="group-hover:rotate-45 ease-in-out transition-all"
          />
        </div>
      </button>
    </div>
  );
};


export default WrapButton;

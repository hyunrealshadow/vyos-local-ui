import { Plus } from 'lucide-react';

export interface FloatingAddButtonProps {
  label: string;
  onClick: () => void;
}

export function FloatingAddButton({ label, onClick }: FloatingAddButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="fixed right-5 bottom-6 z-30 flex size-12 cursor-pointer items-center justify-center rounded-full bg-[#FF9101] text-white shadow-[0_4px_12px_rgba(0,0,0,0.18)] ring-1 ring-black/10 transition-transform hover:bg-[#FFBF12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] focus-visible:ring-offset-2 active:scale-95 lg:hidden dark:text-[#303237] dark:focus-visible:ring-offset-[#202027]"
    >
      <Plus className="size-6" strokeWidth={2.5} />
    </button>
  );
}

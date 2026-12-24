/** Ilustração do cartão da home; não é um tabuleiro jogável. */
export function SudokuPreview() {
  const cells = [5, 0, 8, 0, 4, 0, 1, 0, 7, 0, 2, 0, 6, 0, 9, 0, 3, 0, 9, 0, 1, 0, 7, 0, 4, 0, 6, 0, 8, 0, 2, 0, 5, 0, 1, 0, 7, 0, 3, 0, 9, 0, 6, 0, 2, 0, 4, 0, 6, 0, 8, 0, 1, 0, 9, 0, 1, 0, 5, 0, 3, 0, 7, 0, 6, 0, 8, 0, 2, 0, 5, 0, 3, 0, 9, 0, 4, 0, 1, 0, 8];
  return (
    <div aria-hidden="true" className="mx-8 my-5 grid aspect-square w-full max-w-[228px] grid-cols-9 overflow-hidden rounded-xl border border-[#eccbd7] bg-white shadow-[0_8px_24px_-16px_rgba(120,63,85,.35)]">
      {cells.map((n, i) => <div key={i} className={`flex items-center justify-center border-r border-b border-[#f4e4ea] text-[10px] font-bold text-[#8d6d7b] ${i % 3 === 2 && i % 9 !== 8 ? "border-r-2 border-r-[#eac2d1]" : ""} ${Math.floor(i / 9) % 3 === 2 && i < 72 ? "border-b-2 border-b-[#eac2d1]" : ""} ${i === 31 ? "bg-[#fdebf1] text-[#d47799]" : ""}`}>{n || ""}</div>)}
    </div>
  );
}

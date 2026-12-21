interface FanchantPageProps {
  onNavigate?: (path: string) => void;
}

export function FanchantPage(_props: FanchantPageProps) {
  return (
    <main className="w-full min-h-screen flex items-center justify-center px-6 py-24 text-center text-[#1D1B24] dark:text-[#F4F3F8]">
      <div className="max-w-2xl space-y-3 text-base sm:text-lg leading-relaxed">
        <p>
          ยังไม่เปิดให้เข้าใช้งาน ทีมงานกำลังดำเนินการรวบรวมข้อมูลแฟนชานท์ ขออภัยในความไม่สะดวก จากทีมงาน PRIZE FOR DICE
        </p>
        <p>
          Not yet open for access. The team is currently in the process of gathering fan chant information. We apologize for the inconvenience. — The PRIZE FOR DICE team
        </p>
      </div>
    </main>
  );
}

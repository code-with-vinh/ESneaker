export default function Footer() {
  return (
    <footer className="border-t-4 sm:border-t-8 border-black bg-yellow-400 py-10 mt-auto overflow-hidden relative isolate">
      {/* Inner subtle halftone texture */}
      <div className="absolute inset-0 bg-[#000] opacity-[0.05] mix-blend-multiply [background-image:radial-gradient(#000_2px,transparent_2px)] [background-size:16px_16px] pointer-events-none -z-10"></div>
      
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          
          <div 
            className="text-6xl font-black text-white px-4 py-1 hover:text-cyan-400 transition-colors cursor-default -rotate-3 border-4 border-black bg-black shadow-[6px_6px_0_0_#000] inline-block"
            style={{ fontFamily: "'Sedgwick Ave Display', cursive" }}
          >
            ESNEAKER
          </div>

          <div className="flex flex-col items-center md:items-end gap-3">
            <p className="text-center font-black uppercase tracking-widest text-black/80 text-sm border-b-2 border-black/30 pb-2">
              © 2026 ESNEAKER OFFICIAL. DỰ ÁN SBA.
            </p>
            <div className="flex items-center gap-2 font-black uppercase text-2xl mt-1 cursor-default">
              <span className="text-white bg-black px-4 py-1 shadow-[3px_3px_0_0_rgba(255,255,255,0.5)] skew-x-[-10deg]">NHÓM</span>
              <span className="text-black bg-cyan-400 border-2 border-black px-4 py-1 shadow-[4px_4px_0_0_#000] rotate-6 hover:-rotate-6 transition-transform">1</span>
            </div>
          </div>
          
        </div>
      </div>
    </footer>
  );
}

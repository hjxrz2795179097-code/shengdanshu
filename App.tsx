
import React, { useState, useCallback, useRef } from 'react';
import { Scene } from './components/Scene';
import { generateLuxuryWish } from './services/geminiService';
import { OrnamentData, WishState } from './types';

// Icons
const CloseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const StarIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-arix-gold">
    <path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.006z" clipRule="evenodd" />
  </svg>
);

const CameraIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
  </svg>
);

const App: React.FC = () => {
  const [wishState, setWishState] = useState<WishState>({
    isLoading: false,
    text: null,
    error: null,
  });
  
  const [selectedOrnament, setSelectedOrnament] = useState<OrnamentData | null>(null);
  const [isExploded, setIsExploded] = useState(false);
  
  // Image Upload State
  const [userImages, setUserImages] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleOrnamentSelect = useCallback(async (ornament: OrnamentData) => {
    setSelectedOrnament(ornament);
    setWishState({ isLoading: true, text: null, error: null });

    // Determine type string for prompt
    let typeStr = "Christmas Ornament";
    if (ornament.id === 999) typeStr = "The Grand Star";
    else if (ornament.materialType === 'velvet') typeStr = "Red Velvet Sphere";
    else if (ornament.materialType === 'gold') typeStr = "Solid Gold Bauble";
    else typeStr = "Diamond Prism";

    const wish = await generateLuxuryWish(typeStr);
    
    setWishState({
      isLoading: false,
      text: wish,
      error: null
    });
  }, []);

  const resetSelection = () => {
    setSelectedOrnament(null);
    setWishState({ isLoading: false, text: null, error: null });
  };

  const toggleViewMode = () => {
    setIsExploded(prev => !prev);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Create Canvas for Polaroid Effect
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Output size
        const WIDTH = 500;
        const HEIGHT = 600;
        canvas.width = WIDTH;
        canvas.height = HEIGHT;

        // 1. Fill White Background (Polaroid Base)
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        // 2. Draw Image (Square Crop logic to fit top area)
        const photoSize = 450;
        const margin = 25;
        
        // Calculate crop to cover the square area
        const scale = Math.max(photoSize / img.width, photoSize / img.height);
        const x = (photoSize - img.width * scale) / 2;
        const y = (photoSize - img.height * scale) / 2;
        
        ctx.save();
        ctx.translate(margin, margin);
        ctx.beginPath();
        ctx.rect(0, 0, photoSize, photoSize);
        ctx.clip();
        ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
        ctx.restore();

        // 3. Add shadow/depth to the inner photo edge (Optional luxury detail)
        ctx.strokeStyle = 'rgba(0,0,0,0.1)';
        ctx.strokeRect(margin, margin, photoSize, photoSize);

        // 4. Export to Base64 JPEG
        const base64 = canvas.toDataURL('image/jpeg', 0.85);
        setUserImages(prev => [base64, ...prev]);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="relative w-full h-full bg-arix-emerald-dark text-white font-serif selection:bg-arix-gold selection:text-black">
      
      {/* 3D Scene Layer */}
      <div className="absolute inset-0 z-0">
        <Scene onOrnamentSelect={handleOrnamentSelect} isExploded={isExploded} userImages={userImages} />
      </div>

      {/* Brand Header */}
      <header className="absolute top-0 left-0 w-full p-8 z-10 pointer-events-none flex justify-between items-start">
        <div className="flex flex-col">
          <h1 className="font-display text-4xl tracking-widest text-arix-gold drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
            ARIX
          </h1>
          <span className="text-xs tracking-[0.3em] text-arix-gold-light opacity-80 uppercase mt-1">
            Signature Collection
          </span>
        </div>
        <div className="hidden md:block text-right pointer-events-auto">
          {/* User Gallery Preview (Small thumbnails) */}
          <div className="flex space-x-2 justify-end mb-2">
            {userImages.map((img, idx) => (
              <img key={idx} src={img} alt="Memory" className="w-10 h-12 object-cover border border-white/20 shadow-lg transform hover:scale-110 transition-transform" />
            ))}
          </div>
          <p className="text-xs tracking-widest text-white/50">INTERACTIVE EXPERIENCE</p>
          <p className="text-xs tracking-widest text-arix-gold mt-1">EST. 2025</p>
        </div>
      </header>

      {/* Hidden File Input */}
      <input 
        type="file" 
        accept="image/*" 
        ref={fileInputRef} 
        onChange={handleFileUpload} 
        className="hidden" 
      />

      {/* Control Bar (Center Bottom) */}
      {!selectedOrnament && (
        <div className="absolute bottom-10 left-0 w-full flex flex-col items-center justify-center z-10 pointer-events-auto space-y-6">
           
           <div className="flex items-center space-x-6">
             {/* Toggle Button */}
             <button 
               onClick={toggleViewMode}
               className="group flex items-center justify-center space-x-3 bg-black/40 backdrop-blur-md border border-arix-gold/30 px-8 py-3 hover:bg-arix-gold/10 transition-all duration-500 rounded-full"
             >
               <span className={`w-2 h-2 rounded-full ${isExploded ? 'bg-red-500' : 'bg-arix-gold'} shadow-[0_0_8px_currentColor] transition-colors duration-500`}></span>
               <span className="text-xs tracking-[0.2em] uppercase text-arix-gold font-bold">
                 {isExploded ? "Reform Structure" : "Disperse Elements"}
               </span>
             </button>

             {/* Upload Button */}
             <button 
                onClick={() => fileInputRef.current?.click()}
                className="group flex items-center justify-center w-12 h-12 bg-black/40 backdrop-blur-md border border-arix-gold/30 rounded-full hover:bg-arix-gold/20 hover:border-arix-gold transition-all duration-300"
                title="Capture Memory"
             >
               <div className="text-arix-gold group-hover:scale-110 transition-transform">
                 <CameraIcon />
               </div>
             </button>
           </div>

           <p className="text-white/40 text-[10px] tracking-[0.2em] uppercase font-light pointer-events-none">
            {isExploded ? "Chaos Mode Active" : "Tap an ornament to reveal your fortune"}
          </p>
        </div>
      )}

      {/* Modal / Card Overlay */}
      {selectedOrnament && (
        <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm transition-all duration-500">
          <div className="relative max-w-lg w-full bg-[#051109]/90 border border-arix-gold/30 p-1">
            {/* Inner Border for that double-border luxury look */}
            <div className="border border-arix-gold p-8 md:p-12 text-center relative overflow-hidden">
              
              {/* Corner Decorations */}
              <div className="absolute top-2 left-2 w-4 h-4 border-t border-l border-arix-gold"></div>
              <div className="absolute top-2 right-2 w-4 h-4 border-t border-r border-arix-gold"></div>
              <div className="absolute bottom-2 left-2 w-4 h-4 border-b border-l border-arix-gold"></div>
              <div className="absolute bottom-2 right-2 w-4 h-4 border-b border-r border-arix-gold"></div>

              {/* Close Button */}
              <button 
                onClick={resetSelection}
                className="absolute top-4 right-4 text-arix-gold hover:text-white transition-colors duration-300"
              >
                <CloseIcon />
              </button>

              {/* Content */}
              <div className="space-y-6">
                <div className="flex justify-center mb-4">
                  <StarIcon />
                </div>
                
                <h2 className="text-arix-gold font-display text-2xl md:text-3xl uppercase tracking-wider">
                  {selectedOrnament.id === 999 ? "Apex Ascension" : "The Golden Prophecy"}
                </h2>
                
                <div className="w-16 h-[1px] bg-arix-gold mx-auto opacity-50 my-4"></div>

                {wishState.isLoading ? (
                  <div className="py-8 space-y-3">
                    <p className="text-white/60 italic animate-pulse">Consulting the ether...</p>
                  </div>
                ) : (
                  <div className="py-2">
                    <p className="text-lg md:text-xl leading-relaxed text-gray-100 font-serif italic">
                      "{wishState.text}"
                    </p>
                  </div>
                )}

                <div className="pt-6">
                  <button 
                    onClick={resetSelection}
                    className="group relative px-8 py-3 bg-transparent overflow-hidden"
                  >
                    <span className="relative z-10 text-xs font-bold tracking-[0.2em] text-arix-gold uppercase group-hover:text-[#001a0d] transition-colors duration-300">
                      Claim This Future
                    </span>
                    <div className="absolute inset-0 border border-arix-gold/50 group-hover:border-arix-gold transition-colors duration-300"></div>
                    <div className="absolute inset-0 bg-arix-gold transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left"></div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;

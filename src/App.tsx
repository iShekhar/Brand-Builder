/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { 
  Sparkles, 
  Image as ImageIcon, 
  Layout, 
  Newspaper, 
  Share2, 
  Loader2, 
  ArrowRight,
  RefreshCw,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Types
interface GeneratedImage {
  id: string;
  type: 'product' | 'billboard' | 'newspaper' | 'social';
  url: string;
  label: string;
  aspectRatio: string;
  description: string;
}

export default function App() {
  const [productDescription, setProductDescription] = useState('');
  const [brandName, setBrandName] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState<'idle' | 'generating-base' | 'generating-variants' | 'complete'>('idle');

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

  const generateBrand = async () => {
    if (!productDescription) return;

    setIsGenerating(true);
    setError(null);
    setImages([]);
    setCurrentStep('generating-base');

    try {
      // 1. Generate the Base Product Image
      const basePrompt = `A high-quality, professional studio product photograph of ${productDescription}. The brand name is "${brandName}". Clean background, commercial lighting, 8k resolution, minimalist aesthetic. NO PEOPLE in the image. Focus purely on the product design and branding.`;
      
      const baseResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: basePrompt }] },
        config: { imageConfig: { aspectRatio: "1:1" } },
      });

      let baseImageUrl = '';
      for (const part of baseResponse.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          baseImageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }

      if (!baseImageUrl) throw new Error("Failed to generate base product image.");

      const baseImage: GeneratedImage = {
        id: 'base-product',
        type: 'product',
        url: baseImageUrl,
        label: 'Core Product Identity',
        aspectRatio: '1:1',
        description: 'The foundation of your brand visual language.'
      };

      setImages([baseImage]);
      setCurrentStep('generating-variants');

      // 2. Generate Variants using the base image for consistency
      const variants = [
        { 
          type: 'billboard' as const, 
          label: 'City Billboard', 
          aspectRatio: '16:9', 
          prompt: `A massive outdoor billboard in a clean, modern urban setting featuring the product from the attached image. The billboard should have a minimalist layout with the product as the hero. NO PEOPLE. Bright daylight, high contrast, professional advertising photography.`
        },
        { 
          type: 'newspaper' as const, 
          label: 'Full-Page Print Ad', 
          aspectRatio: '3:4', 
          prompt: `A full-page premium magazine or newspaper advertisement featuring the product from the attached image. High-end editorial style, elegant typography placeholders, clean layout. NO PEOPLE. Focus on the product's texture and form.`
        },
        { 
          type: 'social' as const, 
          label: 'Social Media Post', 
          aspectRatio: '9:16', 
          prompt: `A trendy, high-end social media story post for the product from the attached image. Modern aesthetic, creative lighting, vibrant but professional. NO PEOPLE. Optimized for mobile viewing.`
        }
      ];

      const variantResults: GeneratedImage[] = [];

      for (const variant of variants) {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: {
            parts: [
              {
                inlineData: {
                  data: baseImageUrl.split(',')[1],
                  mimeType: 'image/png'
                }
              },
              { text: variant.prompt }
            ]
          },
          config: { imageConfig: { aspectRatio: variant.aspectRatio as any } },
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
          if (part.inlineData) {
            variantResults.push({
              id: `variant-${variant.type}`,
              type: variant.type,
              url: `data:image/png;base64,${part.inlineData.data}`,
              label: variant.label,
              aspectRatio: variant.aspectRatio,
              description: `Visualizing your brand in a ${variant.type} format.`
            });
            break;
          }
        }
      }

      setImages(prev => [...prev, ...variantResults]);
      setCurrentStep('complete');
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred during generation.");
      setCurrentStep('idle');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans">
      {/* Header */}
      <header className="px-6 py-8 border-b border-zinc-100 flex justify-between items-center bg-white/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-zinc-900 rounded-xl flex items-center justify-center">
            <Sparkles className="text-white w-6 h-6" />
          </div>
          <h1 className="text-2xl font-display font-bold tracking-tight">Brand Builder</h1>
        </div>
        <div className="flex items-center gap-4 text-sm font-medium text-zinc-500">
          <span className="hidden sm:inline">Powered by Nano-Banana</span>
          <div className="h-4 w-[1px] bg-zinc-200 hidden sm:block"></div>
          <button 
            onClick={() => window.location.reload()}
            className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-6 lg:p-12">
        <div className="grid lg:grid-cols-[400px_1fr] gap-12">
          
          {/* Sidebar: Controls */}
          <aside className="space-y-8">
            <section className="space-y-6">
              <div className="space-y-2">
                <h2 className="text-lg font-display font-semibold">Product Vision</h2>
                <p className="text-sm text-zinc-500">Describe the product you want to build a brand for.</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Brand Name</label>
                  <input 
                    type="text"
                    placeholder="e.g. Lumina, Zenith, Aura..."
                    className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900/5 focus:border-zinc-900 transition-all"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Product Description</label>
                  <textarea 
                    rows={5}
                    placeholder="e.g. A sleek, matte black espresso machine with copper accents and a minimalist digital display..."
                    className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900/5 focus:border-zinc-900 transition-all resize-none"
                    value={productDescription}
                    onChange={(e) => setProductDescription(e.target.value)}
                  />
                </div>

                <button 
                  onClick={generateBrand}
                  disabled={isGenerating || !productDescription}
                  className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                    isGenerating || !productDescription 
                    ? 'bg-zinc-100 text-zinc-400 cursor-not-allowed' 
                    : 'bg-zinc-900 text-white hover:bg-zinc-800 active:scale-[0.98]'
                  }`}
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Generating Brand...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      <span>Build Brand Identity</span>
                    </>
                  )}
                </button>
              </div>
            </section>

            {/* Status Info */}
            <AnimatePresence>
              {isGenerating && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="p-4 rounded-xl bg-zinc-50 border border-zinc-100 space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${currentStep === 'generating-base' ? 'bg-zinc-900 animate-pulse' : 'bg-emerald-500'}`}></div>
                    <span className="text-sm font-medium">Generating Product Core</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${currentStep === 'generating-variants' ? 'bg-zinc-900 animate-pulse' : currentStep === 'complete' ? 'bg-emerald-500' : 'bg-zinc-200'}`}></div>
                    <span className="text-sm font-medium">Creating Brand Mediums</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {error && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-100 text-red-600 text-sm">
                {error}
              </div>
            )}

            <div className="p-4 rounded-xl border border-zinc-100 bg-zinc-50/50 flex gap-3">
              <Info className="w-5 h-5 text-zinc-400 shrink-0" />
              <p className="text-xs text-zinc-500 leading-relaxed">
                Our AI ensures brand consistency by using your primary product shot as a reference for all marketing materials. No people will be included in the visuals.
              </p>
            </div>
          </aside>

          {/* Main Content: Results */}
          <section className="space-y-12">
            {images.length === 0 && !isGenerating ? (
              <div className="h-full min-h-[500px] flex flex-col items-center justify-center text-center space-y-6 border-2 border-dashed border-zinc-100 rounded-3xl p-12">
                <div className="w-20 h-20 bg-zinc-50 rounded-full flex items-center justify-center">
                  <Layout className="w-10 h-10 text-zinc-300" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-display font-semibold">Your Brand Canvas</h3>
                  <p className="text-zinc-500 max-w-sm">
                    Enter your product details to see it come to life across different mediums.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-16">
                {/* Hero Section */}
                {images.find(img => img.type === 'product') && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="space-y-6"
                  >
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h3 className="text-2xl font-display font-bold">The Core Identity</h3>
                        <p className="text-zinc-500">The primary visual reference for your product.</p>
                      </div>
                      <div className="px-3 py-1 bg-zinc-100 rounded-full text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        1:1 Square
                      </div>
                    </div>
                    <div className="aspect-square bg-zinc-100 rounded-3xl overflow-hidden shadow-2xl shadow-zinc-200/50 border border-zinc-100">
                      <img 
                        src={images.find(img => img.type === 'product')?.url} 
                        alt="Product Core"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </motion.div>
                )}

                {/* Variants Grid */}
                <div className="grid md:grid-cols-2 gap-8">
                  <AnimatePresence mode="popLayout">
                    {images.filter(img => img.type !== 'product').map((img, idx) => (
                      <motion.div 
                        key={img.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="space-y-4 group"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {img.type === 'billboard' && <Layout className="w-4 h-4 text-zinc-400" />}
                            {img.type === 'newspaper' && <Newspaper className="w-4 h-4 text-zinc-400" />}
                            {img.type === 'social' && <Share2 className="w-4 h-4 text-zinc-400" />}
                            <h4 className="font-display font-semibold">{img.label}</h4>
                          </div>
                          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{img.aspectRatio}</span>
                        </div>
                        <div className={`relative overflow-hidden rounded-2xl bg-zinc-50 border border-zinc-100 transition-all group-hover:shadow-xl group-hover:shadow-zinc-200/50`}
                             style={{ aspectRatio: img.aspectRatio.replace(':', '/') }}>
                          <img 
                            src={img.url} 
                            alt={img.label}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {/* Loading Placeholders for variants */}
                  {currentStep === 'generating-variants' && images.length < 4 && (
                    <div className="col-span-full grid md:grid-cols-2 gap-8">
                      {[1, 2, 3].slice(0, 4 - images.length).map((i) => (
                        <div key={i} className="space-y-4 animate-pulse">
                          <div className="h-4 w-32 bg-zinc-100 rounded"></div>
                          <div className="aspect-video bg-zinc-50 rounded-2xl border border-zinc-100 flex items-center justify-center">
                            <Loader2 className="w-6 h-6 text-zinc-200 animate-spin" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-12 border-t border-zinc-100 bg-zinc-50/30">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2 opacity-50">
            <Sparkles className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-widest">Brand Builder AI</span>
          </div>
          <p className="text-xs text-zinc-400">
            &copy; {new Date().getFullYear()} Brand Builder. All images are AI generated.
          </p>
          <div className="flex gap-6">
            <a href="#" className="text-xs font-bold uppercase tracking-widest text-zinc-400 hover:text-zinc-900 transition-colors">Privacy</a>
            <a href="#" className="text-xs font-bold uppercase tracking-widest text-zinc-400 hover:text-zinc-900 transition-colors">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

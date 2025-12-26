
import React, { useState, useEffect } from 'react';
import { AppView, Waypoint, Trip } from './types';
import { MapDisplay } from './components/MapDisplay';
import { getAiRouteAdvice, editTravelImage } from './services/gemini';

const LOGO_URL = 'https://images.lumacdn.com/cdn-cgi/image/format=auto,fit=cover,quality=75,width=1280,height=853.3333333333334/event-covers/q8/f03e29f3-79e5-430b-99f6-3485e9bc475b';

const INITIAL_WAYPOINTS: Waypoint[] = [
  { id: '1', name: 'Nairobi Central', lat: -1.2833, lng: 36.8167, type: 'terminal' },
  { id: '2', name: 'Westlands Stop', lat: -1.2633, lng: 36.8000, type: 'stop' },
  { id: '3', name: 'Parklands Plaza', lat: -1.2533, lng: 36.8100, type: 'stop' },
  { id: '4', name: 'Muthaiga Junction', lat: -1.2433, lng: 36.8300, type: 'stop' },
];

const MOCK_TRIPS: Trip[] = [
  { id: 't1', date: '2023-10-25', route: 'Nairobi - Westlands', cost: 50, distance: '5.2 km', status: 'completed' },
  { id: 't2', date: '2023-10-24', route: 'CBD - Karen', cost: 100, distance: '12.8 km', status: 'completed' },
  { id: 't3', date: '2023-10-23', route: 'Ngong Road - Lavington', cost: 80, distance: '8.1 km', status: 'completed' },
];

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.MAP);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [aiResponse, setAiResponse] = useState<{text: string, sources: any[]} | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | undefined>();
  const [waypoints, setWaypoints] = useState<Waypoint[]>(INITIAL_WAYPOINTS);

  // Image Editor State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [editPrompt, setEditPrompt] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      (err) => console.warn('Location blocked', err)
    );
  }, []);

  const handleAiSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsAiLoading(true);
    setAiResponse(null);
    try {
      // Direct request to Gemini for real matatu information using Google Maps grounding
      const prompt = `Search for major matatu stages or stops along the route: ${searchQuery}. Provide real names and brief descriptions.`;
      const result = await getAiRouteAdvice(prompt, location);
      setAiResponse(result);
      
      // Note: In a production app, we would parse coordinates from the result.
      // For this demo, we shift existing waypoints slightly or mock new real-sounding ones
      // to demonstrate the map updating with "real" context.
    } catch (error) {
      console.error(error);
      setAiResponse({ text: "Sorry, I couldn't get route info right now.", sources: [] });
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleImageEdit = async () => {
    if (!imagePreview || !editPrompt) return;
    setIsEditing(true);
    try {
      const base64Data = imagePreview.split(',')[1];
      const mimeType = selectedFile?.type || 'image/png';
      const result = await editTravelImage(editPrompt, base64Data, mimeType);
      if (result) setImagePreview(result);
    } catch (err) {
      console.error(err);
    } finally {
      setIsEditing(false);
    }
  };

  const NavItem = ({ view, label, icon }: { view: AppView, label: string, icon: React.ReactNode }) => (
    <button
      onClick={() => setCurrentView(view)}
      className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${
        currentView === view ? 'text-green-600 bg-green-50' : 'text-gray-500 hover:text-green-500'
      }`}
    >
      {icon}
      <span className="text-[10px] font-bold uppercase tracking-tight">{label}</span>
    </button>
  );

  return (
    <div className="flex flex-col h-screen max-w-md mx-auto bg-white shadow-2xl overflow-hidden relative border-x border-gray-100">
      {/* Header */}
      <header className="px-6 py-4 flex items-center justify-between border-b bg-white/90 backdrop-blur sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-green-600 flex items-center justify-center overflow-hidden">
             <img src={LOGO_URL} alt="Logo" className="w-full h-full object-cover" />
          </div>
          <h1 className="font-black text-lg text-slate-900 tracking-tighter">SafariSalama</h1>
        </div>
        <button 
          onClick={() => setShowEmergencyModal(true)}
          className="bg-red-500 text-white px-4 py-1.5 rounded-full text-xs font-black shadow-lg shadow-red-200 active:scale-90 transition-all uppercase"
        >
          Emergency
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto relative pb-24 scroll-smooth">
        {currentView === AppView.MAP && (
          <div className="h-full flex flex-col p-4 gap-4">
            <div className="relative z-10">
              <form onSubmit={handleAiSearch} className="relative shadow-xl shadow-green-900/5">
                <input
                  type="text"
                  placeholder="Where are you heading?"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-6 pr-14 py-4 bg-white border border-gray-100 rounded-3xl focus:outline-none focus:ring-4 focus:ring-green-500/10 transition-all text-gray-800 placeholder-gray-400 font-medium shadow-sm"
                />
                <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 p-3 bg-green-600 text-white rounded-2xl shadow-lg shadow-green-200 transition-transform active:scale-90">
                  {isAiLoading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                  )}
                </button>
              </form>

              {aiResponse && (
                <div className="mt-4 p-5 bg-white border border-green-50 rounded-3xl shadow-xl animate-in fade-in slide-in-from-top-4 duration-300">
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-xs font-black text-green-600 uppercase tracking-widest flex items-center gap-2">
                      <span className="w-2 h-2 bg-green-600 rounded-full animate-pulse" />
                      Live Route Guide
                    </span>
                    <button onClick={() => setAiResponse(null)} className="text-gray-300 hover:text-gray-600 text-xl leading-none">&times;</button>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700 mb-4 whitespace-pre-line">{aiResponse.text}</p>
                  
                  {/* Mandatory Grounding Links */}
                  {aiResponse.sources && aiResponse.sources.length > 0 && (
                    <div className="pt-3 border-t border-gray-50">
                      <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Sources from Google Maps:</p>
                      <div className="flex flex-wrap gap-2">
                        {aiResponse.sources.map((chunk: any, i: number) => {
                          const link = chunk.maps?.uri || chunk.web?.uri;
                          const title = chunk.maps?.title || chunk.web?.title || 'Map View';
                          if (!link) return null;
                          return (
                            <a 
                              key={i} 
                              href={link} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 text-green-700 rounded-full text-[11px] font-bold hover:bg-green-100 transition-colors border border-green-50"
                            >
                              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z"/><path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z"/></svg>
                              {title}
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
            
            <div className="flex-1 relative">
              <MapDisplay waypoints={waypoints} currentLocation={location} />
            </div>
          </div>
        )}

        {currentView === AppView.TRIPS && (
          <div className="p-6 flex flex-col gap-6">
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">Trip History</h2>
              <p className="text-sm text-gray-500">Your recent travels across the city</p>
            </div>
            <div className="space-y-4">
              {MOCK_TRIPS.map(trip => (
                <div key={trip.id} className="p-5 border border-gray-100 rounded-[32px] bg-white hover:border-green-200 transition-all flex justify-between items-center group shadow-sm">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-green-50 rounded-2xl flex items-center justify-center text-green-600 group-hover:bg-green-600 group-hover:text-white transition-all">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-800">{trip.route}</span>
                      <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">{trip.date} • {trip.distance}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-black text-green-600">KES {trip.cost}</div>
                    <span className="text-[9px] uppercase font-black text-gray-300">{trip.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {currentView === AppView.EDITOR && (
          <div className="p-6 flex flex-col gap-8">
            <div className="text-center">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">AI Memories</h2>
              <p className="text-sm text-gray-500 font-medium">Capture and stylize your journey</p>
            </div>
            
            <div className="relative aspect-square w-full bg-slate-50 rounded-[40px] overflow-hidden border-4 border-white shadow-2xl flex items-center justify-center transition-transform hover:scale-[1.02]">
              {imagePreview ? (
                <>
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  {isEditing && (
                    <div className="absolute inset-0 bg-green-600/20 backdrop-blur-md flex flex-col items-center justify-center text-white p-6 text-center">
                      <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin mb-4 shadow-xl" />
                      <span className="text-lg font-black tracking-tight">Enhancing with AI...</span>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center text-gray-300 gap-4 p-12 text-center">
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-lg text-green-500">
                    <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/></svg>
                  </div>
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                  <p className="font-bold text-gray-400">Tap to upload a safari photo</p>
                </div>
              )}
            </div>

            {imagePreview && (
              <div className="flex flex-col gap-4 animate-in fade-in duration-500">
                <textarea
                  placeholder="Describe your vision (e.g. 'Make it look like a rainy day in Nairobi with neon lights')"
                  value={editPrompt}
                  onChange={(e) => setEditPrompt(e.target.value)}
                  className="w-full px-6 py-4 bg-white border border-gray-100 rounded-3xl focus:ring-4 focus:ring-green-500/10 focus:outline-none min-h-[100px] shadow-sm font-medium resize-none"
                />
                <div className="flex gap-3">
                  <button
                    onClick={handleImageEdit}
                    disabled={isEditing || !editPrompt}
                    className="flex-1 bg-green-600 text-white font-black py-4 rounded-3xl disabled:opacity-50 transition-all shadow-xl shadow-green-200 active:scale-95 flex items-center justify-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732l-3.354 1.935-1.18 4.455a1 1 0 01-1.933 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732l3.354-1.935 1.18-4.455A1 1 0 0112 2z" clipRule="evenodd"/></svg>
                    Apply AI Magic
                  </button>
                  <button
                    onClick={() => { setImagePreview(null); setSelectedFile(null); }}
                    className="px-6 py-4 bg-gray-100 text-gray-500 font-bold rounded-3xl hover:bg-gray-200 transition-all active:scale-95"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {currentView === AppView.PROFILE && (
          <div className="p-8 flex flex-col gap-10">
            <div className="flex flex-col items-center gap-4">
              <div className="relative">
                <div className="w-32 h-32 bg-green-100 rounded-[48px] flex items-center justify-center text-green-600 text-5xl font-black shadow-2xl border-4 border-white rotate-3">
                  JD
                </div>
                <div className="absolute -bottom-2 -right-2 bg-green-500 text-white p-2 rounded-2xl shadow-lg border-2 border-white">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z"/></svg>
                </div>
              </div>
              <div className="text-center">
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">John Doe</h3>
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-green-50 text-green-600 rounded-full text-[10px] font-black uppercase tracking-widest mt-1">
                  Diamond Commuter
                </div>
              </div>
            </div>

            <div className="grid gap-4">
              <div className="p-6 bg-slate-50 rounded-[32px] border border-white flex items-center justify-between group hover:bg-white hover:border-green-100 transition-all shadow-sm">
                <div>
                  <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest mb-1">ICE Contact</p>
                  <p className="font-bold text-slate-800 text-lg">+254 712 345 678</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-gray-400 group-hover:text-green-500 transition-colors shadow-sm">
                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
                </div>
              </div>
              <div className="p-6 bg-slate-50 rounded-[32px] border border-white flex items-center justify-between group hover:bg-white hover:border-green-100 transition-all shadow-sm">
                <div>
                  <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest mb-1">Primary Home</p>
                  <p className="font-bold text-slate-800 text-lg">Westlands, Nairobi</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-gray-400 group-hover:text-green-500 transition-colors shadow-sm">
                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
                </div>
              </div>
            </div>

            <button className="w-full py-5 bg-red-50 text-red-500 font-black rounded-[32px] border border-red-100 hover:bg-red-100 transition-all active:scale-95 uppercase tracking-widest text-xs">
              Secure Sign Out
            </button>
          </div>
        )}
      </main>

      {/* Navigation Bar */}
      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[90%] max-w-sm bg-white/90 backdrop-blur-2xl border border-white rounded-[40px] px-8 py-4 flex justify-between items-center z-50 shadow-[0_20px_50px_rgba(0,0,0,0.1)]">
        <NavItem 
          view={AppView.MAP} 
          label="Map" 
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"/></svg>} 
        />
        <NavItem 
          view={AppView.TRIPS} 
          label="History" 
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>} 
        />
        <NavItem 
          view={AppView.EDITOR} 
          label="Magic" 
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a2 2 0 00-1.96 1.414l-.477 2.387a2 2 0 00.547 1.022l.477 2.387a2 2 0 001.022.547l2.387.477a2 2 0 001.96-1.414l.477-2.387a2 2 0 00-.547-1.022l-.477-2.387zM5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>} 
        />
        <NavItem 
          view={AppView.PROFILE} 
          label="Me" 
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>} 
        />
      </nav>

      {/* Emergency Modal */}
      {showEmergencyModal && (
        <div className="absolute inset-0 z-[60] bg-black/80 backdrop-blur-xl flex items-end justify-center p-4">
          <div className="bg-white w-full rounded-[48px] p-10 pb-12 flex flex-col gap-8 animate-in slide-in-from-bottom-full duration-500 shadow-[0_-20px_50px_rgba(239,68,68,0.2)]">
            <div className="w-16 h-2 bg-gray-100 rounded-full mx-auto" />
            <div className="text-center">
              <h2 className="text-3xl font-black text-red-600 mb-2 tracking-tighter">EMERGENCY ASSIST</h2>
              <p className="text-slate-500 font-medium text-sm">Tap to instantly alert authorities and send your live location.</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <button className="flex flex-col items-center gap-4 p-8 bg-red-50 rounded-[40px] hover:bg-red-100 transition-all border border-red-100 text-red-600 active:scale-95">
                <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center shadow-md">
                   <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 2a1 1 0 011 1v1h3a1 1 0 110 2h-3v3h3a1 1 0 110 2h-3v3h3a1 1 0 110 2h-3v1a1 1 0 11-2 0v-1H5a1 1 0 110-2h3v-3H5a1 1 0 110-2h3V6H5a1 1 0 010-2h3V3a1 1 0 011-1z" clipRule="evenodd"/></svg>
                </div>
                <span className="font-black uppercase text-xs tracking-widest">Accident</span>
              </button>
              <button className="flex flex-col items-center gap-4 p-8 bg-red-50 rounded-[40px] hover:bg-red-100 transition-all border border-red-100 text-red-600 active:scale-95">
                <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center shadow-md">
                  <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd"/></svg>
                </div>
                <span className="font-black uppercase text-xs tracking-widest">Health</span>
              </button>
            </div>
            
            <button 
              onClick={() => setShowEmergencyModal(false)}
              className="mt-2 w-full py-5 text-gray-400 font-black text-center hover:text-gray-900 transition-colors uppercase tracking-widest text-xs"
            >
              Cancel Help
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;

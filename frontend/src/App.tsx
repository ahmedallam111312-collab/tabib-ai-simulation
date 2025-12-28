import { useState, useEffect, useRef } from 'react';
import axios from 'axios'; // Need direct axios for file upload
import { useChat } from './hooks/useChat';
import { LabResult } from './types';
import { Activity, TestTube, Send, RefreshCw, Upload, X, Plus, FileText, Camera } from 'lucide-react';

const API_URL = 'http://localhost:8000';

function App() {
  const { messages, sendMessage, isLoading, diagnosis, resetChat, requestedTests } = useChat();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 🏥 CLINICAL DATA STATE
  const [temp, setTemp] = useState('');
  const [bp, setBp] = useState('');
  const [hr, setHr] = useState('');

  // 🧪 LABS STATE
  const [labs, setLabs] = useState<LabResult[]>([]);

  // 🪟 MODAL STATE
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'manual' | 'upload'>('manual');

  // Manual Entry State
  const [newLabName, setNewLabName] = useState('');
  const [newLabValue, setNewLabValue] = useState('');
  const [newLabRange, setNewLabRange] = useState('');

  // File Upload State
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Open modal automatically if AI requests tests
  useEffect(() => {
    if (requestedTests.length > 0) {
      setIsModalOpen(true);
    }
  }, [requestedTests]);

  const handleSend = () => {
    if (!input.trim() && labs.length === 0) return;

    const vitalsData: any = {};
    if (temp) vitalsData['Temperature'] = temp + "°C";
    if (bp) vitalsData['BP'] = bp + " mmHg";
    if (hr) vitalsData['HR'] = hr + " bpm";

    sendMessage(input, Object.keys(vitalsData).length ? vitalsData : undefined, labs.length ? labs : undefined);

    setInput('');
    setLabs([]);
  };

  const addLabManual = () => {
    if (newLabName && newLabValue) {
      setLabs([...labs, { name: newLabName, value: newLabValue, ref_range: newLabRange || "N/A" }]);
      setNewLabName(''); setNewLabValue(''); setNewLabRange('');
    }
  };

  // 📸 HANDLE IMAGE UPLOAD
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;

    const file = e.target.files[0];
    const formData = new FormData();
    formData.append('file', file);

    setIsUploading(true);
    try {
      const response = await axios.post(`${API_URL}/scan-lab`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (response.data.status === 'success' && Array.isArray(response.data.labs)) {
        // Append scanned labs to our list
        setLabs(prev => [...prev, ...response.data.labs]);
        setActiveTab('manual'); // Switch back to view results
      } else {
        alert("Could not extract data. Please try manual entry.");
      }
    } catch (error) {
      console.error(error);
      alert("Error uploading file.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900 relative">

      {/* 🌑 MODAL OVERLAY (THE POP OUT PAGE) */}
      {isModalOpen && (
        <div className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">

            {/* Modal Header */}
            <div className="bg-blue-600 p-4 flex justify-between items-center text-white">
              <h2 className="font-bold flex items-center gap-2">
                <TestTube /> Add Laboratory Results
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="hover:bg-blue-700 p-1 rounded">
                <X size={20} />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex border-b border-slate-200">
              <button
                onClick={() => setActiveTab('manual')}
                className={`flex-1 p-3 text-sm font-bold ${activeTab === 'manual' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-400'}`}
              >
                Manual Entry
              </button>
              <button
                onClick={() => setActiveTab('upload')}
                className={`flex-1 p-3 text-sm font-bold flex items-center justify-center gap-2 ${activeTab === 'upload' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-400'}`}
              >
                <Camera size={16} /> Scan Photo (AI)
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 bg-slate-50">

              {/* TAB 1: MANUAL */}
              {activeTab === 'manual' && (
                <div className="space-y-4">
                  {requestedTests.length > 0 && (
                    <div className="bg-yellow-50 border border-yellow-200 p-3 rounded text-sm text-yellow-800 mb-4">
                      <strong>Doctor requested:</strong> {requestedTests.map(t => t.name).join(", ")}
                    </div>
                  )}

                  <input type="text" placeholder="Test Name (e.g. Troponin)" className="w-full p-3 border rounded-lg focus:ring-2 ring-blue-500 outline-none"
                    value={newLabName} onChange={e => setNewLabName(e.target.value)} />
                  <div className="flex gap-3">
                    <input type="text" placeholder="Value (e.g. 0.5)" className="w-1/2 p-3 border rounded-lg"
                      value={newLabValue} onChange={e => setNewLabValue(e.target.value)} />
                    <input type="text" placeholder="Ref Range (<0.04)" className="w-1/2 p-3 border rounded-lg"
                      value={newLabRange} onChange={e => setNewLabRange(e.target.value)} />
                  </div>
                  <button onClick={addLabManual} className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 flex justify-center items-center gap-2">
                    <Plus size={18} /> Add Result
                  </button>
                </div>
              )}

              {/* TAB 2: UPLOAD */}
              {activeTab === 'upload' && (
                <div className="text-center py-8 border-2 border-dashed border-slate-300 rounded-xl bg-white hover:bg-blue-50 transition-colors relative">
                  {isUploading ? (
                    <div className="animate-pulse text-blue-600 font-bold">Scanning Document...</div>
                  ) : (
                    <>
                      <Upload className="mx-auto text-slate-400 mb-2" size={40} />
                      <p className="text-slate-600 font-medium">Click to upload Lab Report</p>
                      <p className="text-xs text-slate-400 mt-1">Supports JPG, PNG</p>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                    </>
                  )}
                </div>
              )}

              {/* Added Labs List */}
              {labs.length > 0 && (
                <div className="mt-6 border-t border-slate-200 pt-4">
                  <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">Ready to Send</h3>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {labs.map((lab, i) => (
                      <div key={i} className="flex justify-between items-center bg-white p-2 border rounded shadow-sm text-sm">
                        <span className="font-bold text-slate-700">{lab.name}</span>
                        <span className="text-slate-600">{lab.value} <span className="text-xs text-slate-400">({lab.ref_range})</span></span>
                      </div>
                    ))}
                  </div>
                  <button onClick={() => setIsModalOpen(false)} className="w-full mt-4 bg-green-500 text-white py-2 rounded-lg font-bold hover:bg-green-600">
                    Done & Return to Chat
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}


      {/* 🟢 SIDEBAR: CLINICAL DATA INPUTS */}
      <div className="w-80 bg-white border-r border-slate-200 p-4 flex flex-col gap-6 overflow-y-auto hidden md:flex">
        <h2 className="font-bold text-xl text-slate-800 flex items-center gap-2">
          <Activity className="text-blue-600" /> Patient Vitals
        </h2>

        <div className="space-y-3">
          <div><label className="text-xs font-bold text-slate-500">TEMP (°C)</label>
            <input type="number" placeholder="37.0" className="w-full p-2 border rounded" value={temp} onChange={e => setTemp(e.target.value)} /></div>
          <div><label className="text-xs font-bold text-slate-500">BP (mmHg)</label>
            <input type="text" placeholder="120/80" className="w-full p-2 border rounded" value={bp} onChange={e => setBp(e.target.value)} /></div>
          <div><label className="text-xs font-bold text-slate-500">HR (bpm)</label>
            <input type="number" placeholder="72" className="w-full p-2 border rounded" value={hr} onChange={e => setHr(e.target.value)} /></div>
        </div>

        <hr />

        {/* Button to open Modal Manually */}
        <button
          onClick={() => setIsModalOpen(true)}
          className="w-full bg-purple-50 text-purple-700 border border-purple-200 py-3 rounded-lg font-bold flex items-center justify-center gap-2 hover:bg-purple-100 transition-all"
        >
          <TestTube size={18} /> Add/Scan Labs
        </button>

        {/* Labs List (Sidebar View) */}
        <div className="space-y-2">
          {labs.map((lab, i) => (
            <div key={i} className="flex justify-between items-center bg-white p-2 border rounded text-sm shadow-sm">
              <span className="font-bold">{lab.name}</span>
              <span className="text-slate-600">{lab.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 🔵 MAIN CHAT AREA */}
      <div className="flex-1 flex flex-col relative">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
            <h1 className="font-bold text-lg">Tabib AI <span className="text-slate-400 font-normal">| Diagnostic Engine</span></h1>
          </div>
          <button onClick={resetChat} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full">
            <RefreshCw size={20} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] p-4 rounded-2xl shadow-sm whitespace-pre-wrap ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none'
                }`}>
                {msg.content}
              </div>
            </div>
          ))}

          {/* DIAGNOSIS CARD RENDERING (Same as before) */}
          {diagnosis && diagnosis.status === "diagnosis_ready" && diagnosis.primary_diagnosis && (
            <div className="mx-auto max-w-3xl bg-white rounded-xl shadow-lg border-l-4 border-green-500 overflow-hidden mt-8 animate-fade-in">
              <div className="p-6">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h2 className="text-3xl font-bold text-slate-800">{diagnosis.primary_diagnosis.name_english}</h2>
                    <div className="flex gap-3 mt-2">
                      <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-sm font-bold">
                        Confidence: {(diagnosis.primary_diagnosis.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
                {/* ... (Keep your diagnosis content here) ... */}
                <div className="bg-slate-50 p-4 rounded-lg mb-4">
                  <p>{diagnosis.thought_process}</p>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="p-4 bg-white border-t border-slate-200">
          <div className="max-w-4xl mx-auto flex gap-4">
            <button
              onClick={() => setIsModalOpen(true)}
              className="p-4 bg-purple-100 text-purple-600 rounded-xl hover:bg-purple-200 md:hidden"
            >
              <TestTube size={20} />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={labs.length > 0 ? `Ready to send ${labs.length} lab results...` : "Type symptoms..."}
              className="flex-1 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            />
            <button onClick={handleSend} disabled={isLoading} className="bg-blue-600 hover:bg-blue-700 text-white px-6 rounded-xl font-bold transition-colors disabled:opacity-50">
              {isLoading ? '...' : <Send size={18} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
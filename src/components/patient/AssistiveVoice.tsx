import React, { useState, useEffect, useRef } from 'react';
import { User } from '../../types';
import { Volume2, VolumeX, Play, Pause, RotateCcw, Mic, MicOff, Copy, Save, Trash2, Plus, Folder, Settings, AlertTriangle, Heart, Home, Coffee, Pill, Brain, MessageCircle } from 'lucide-react';
import { voiceService, VoiceFolder, VoicePhrase } from '../../services/voiceService';

interface AssistiveVoiceProps {
  user: User;
}

interface CustomFolder {
  id: string;
  name: string;
  color: string;
  timestamp: string;
}

interface CustomPhrase {
  id: string;
  text: string;
  category: string;
  folderId?: string;
  usage: number;
  timestamp: string;
}

interface VoiceSettings {
  voice: string;
  rate: number;
  pitch: number;
  volume: number;
}

const AssistiveVoice: React.FC<AssistiveVoiceProps> = ({ user }) => {
  const [customText, setCustomText] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [customPhrases, setCustomPhrases] = useState<VoicePhrase[]>([]);
  const [customFolders, setCustomFolders] = useState<VoiceFolder[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string>('none');
  const [newPhrase, setNewPhrase] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [editingFolder, setEditingFolder] = useState<string | null>(null);
  const [editingPhrase, setEditingPhrase] = useState<string | null>(null);
  const [editFolderName, setEditFolderName] = useState('');
  const [editPhraseText, setEditPhraseText] = useState('');
  const [folderPhrases, setFolderPhrases] = useState<VoicePhrase[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('Daily Conversation');
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>({
    voice: 'female',
    rate: 1,
    pitch: 1,
    volume: 0.8
  });
  const [accessibilityMode, setAccessibilityMode] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const speechSynthesis = useRef<SpeechSynthesis | null>(null);
  const recognition = useRef<any>(null);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);

  // Emergency phrases - always at top
  const emergencyPhrases = [
    "I need help immediately",
    "Call a doctor",
    "I am having chest pain",
    "I cannot breathe",
    "Emergency assistance needed"
  ];

  // Predefined phrase categories
  const phraseCategories = {
    'Medical': [
      "I am feeling pain",
      "I need a doctor",
      "I am not feeling well",
      "Please check my vitals",
      "I need medication",
      "I have allergies to"
    ],
    'Emergency': [
      "I need help",
      "Call emergency services",
      "I am having difficulty breathing",
      "I feel dizzy",
      "Something is wrong"
    ],
    'Daily Conversation': [
      "Hello, how are you?",
      "Thank you very much",
      "Please help me",
      "I understand",
      "I am not able to speak",
      "Can you repeat that?"
    ],
    'Food & Needs': [
      "I am hungry",
      "Please give me water",
      "I need to use the bathroom",
      "I am thirsty",
      "I don't like this food",
      "More please"
    ],
    'Health Related': [
      "I feel better now",
      "The pain is getting worse",
      "I took my medicine",
      "I need to rest",
      "I am tired",
      "I feel nauseous"
    ],
    'Polite Requests': [
      "Please",
      "Thank you",
      "Excuse me",
      "I'm sorry",
      "You're welcome",
      "Have a good day"
    ],
    'Mental Health': [
      "I am feeling anxious",
      "I need someone to talk to",
      "I am feeling sad",
      "I need support",
      "I am stressed",
      "I feel overwhelmed"
    ],
    'Home Use': [
      "I am going to sleep",
      "Good morning",
      "Good night",
      "I love you",
      "See you later",
      "I am home"
    ]
  };

  useEffect(() => {
    // Initialize speech synthesis
    if ('speechSynthesis' in window) {
      speechSynthesis.current = window.speechSynthesis;
    }

    // Initialize speech recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognition.current = new SpeechRecognition();
      recognition.current.continuous = true;
      recognition.current.interimResults = true;
      recognition.current.lang = 'en-US';

      recognition.current.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + ' ';
          }
        }
        if (finalTranscript) {
          setTranscription(prev => prev + finalTranscript);
        }
      };

      recognition.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };
    }

    loadCustomPhrases();
  }, [user.id]);

  const loadCustomPhrases = async () => {
    try {
      const folders = await voiceService.getFolders(user.id);
      setCustomFolders(folders);
      
      // Load phrases for selected folder
      if (selectedFolder !== 'none') {
        const phrases = await voiceService.getPhrases(selectedFolder);
        setFolderPhrases(phrases);
      } else {
        setFolderPhrases([]);
      }
    } catch (error) {
      console.error('Error loading custom phrases:', error);
    }
  };

  const loadFolderPhrases = async (folderId: string) => {
    try {
      const phrases = await voiceService.getPhrases(folderId);
      setFolderPhrases(phrases);
    } catch (error) {
      console.error('Error loading folder phrases:', error);
    }
  };

  const speakText = (text: string) => {
    if (!speechSynthesis.current) return;

    speechSynthesis.current.cancel();
    utterance.current = new SpeechSynthesisUtterance(text);
    utterance.current.rate = voiceSettings.rate;
    utterance.current.pitch = voiceSettings.pitch;
    utterance.current.volume = voiceSettings.volume;

    const voices = speechSynthesis.current.getVoices();
    const selectedVoice = voices.find(voice => 
      voiceSettings.voice === 'female' 
        ? voice.name.toLowerCase().includes('female') || voice.name.toLowerCase().includes('zira') || voice.name.toLowerCase().includes('hazel')
        : voice.name.toLowerCase().includes('male') || voice.name.toLowerCase().includes('david') || voice.name.toLowerCase().includes('mark')
    ) || voices.find(voice => 
      voiceSettings.voice === 'female' ? voice.gender === 'female' : voice.gender === 'male'
    );
    if (selectedVoice) {
      utterance.current.voice = selectedVoice;
    }

    utterance.current.onstart = () => setIsPlaying(true);
    utterance.current.onend = () => {
      setIsPlaying(false);
      setIsPaused(false);
    };

    speechSynthesis.current.speak(utterance.current);
  };

  const pauseSpeech = () => {
    if (speechSynthesis.current) {
      if (isPaused) {
        speechSynthesis.current.resume();
        setIsPaused(false);
      } else {
        speechSynthesis.current.pause();
        setIsPaused(true);
      }
    }
  };

  const stopSpeech = () => {
    if (speechSynthesis.current) {
      speechSynthesis.current.cancel();
      setIsPlaying(false);
      setIsPaused(false);
    }
  };

  const startListening = () => {
    if (recognition.current) {
      setTranscription('');
      recognition.current.start();
      setIsListening(true);
    }
  };

  const stopListening = () => {
    if (recognition.current) {
      recognition.current.stop();
      setIsListening(false);
    }
  };

  const addCustomFolder = async () => {
    if (!newFolderName.trim()) return;

    try {
      await voiceService.createFolder(user.id, newFolderName);
      await loadCustomPhrases();
      setNewFolderName('');
      setShowCreateFolder(false);
    } catch (error) {
      console.error('Error creating folder:', error);
      alert('Error creating folder');
    }
  };

  const editFolder = async (folderId: string) => {
    if (!editFolderName.trim()) return;

    try {
      await voiceService.updateFolder(folderId, editFolderName);
      await loadCustomPhrases();
      setEditingFolder(null);
      setEditFolderName('');
    } catch (error) {
      console.error('Error updating folder:', error);
      alert('Error updating folder');
    }
  };

  const deleteFolder = async (folderId: string) => {
    try {
      await voiceService.deleteFolder(folderId);
      await loadCustomPhrases();
      if (selectedFolder === folderId) setSelectedFolder('none');
    } catch (error) {
      console.error('Error deleting folder:', error);
      alert('Error deleting folder');
    }
  };

  const addCustomPhrase = async () => {
    if (!newPhrase.trim() || selectedFolder === 'none') return;

    try {
      await voiceService.addPhrase(selectedFolder, newPhrase);
      await loadFolderPhrases(selectedFolder);
      setNewPhrase('');
    } catch (error) {
      console.error('Error adding phrase:', error);
      alert('Error adding phrase');
    }
  };

  const editPhrase = async (phraseId: string) => {
    if (!editPhraseText.trim()) return;

    try {
      await voiceService.updatePhrase(phraseId, editPhraseText);
      await loadFolderPhrases(selectedFolder);
      setEditingPhrase(null);
      setEditPhraseText('');
    } catch (error) {
      console.error('Error updating phrase:', error);
      alert('Error updating phrase');
    }
  };

  const deleteCustomPhrase = async (id: string) => {
    try {
      await voiceService.deletePhrase(id);
      await loadFolderPhrases(selectedFolder);
    } catch (error) {
      console.error('Error deleting phrase:', error);
      alert('Error deleting phrase');
    }
  };

  const incrementUsage = (phraseText: string) => {
    const updated = customPhrases.map(phrase => 
      phrase.text === phraseText ? { ...phrase, usage: phrase.usage + 1 } : phrase
    );
    setCustomPhrases(updated);
    localStorage.setItem(`customPhrases_${user.id}`, JSON.stringify(updated));
  };

  const copyTranscription = () => {
    navigator.clipboard.writeText(transcription);
  };

  const saveTranscription = () => {
    const saved = JSON.parse(localStorage.getItem(`transcriptions_${user.id}`) || '[]');
    const newTranscription = {
      id: Date.now().toString(),
      text: transcription,
      timestamp: new Date().toISOString()
    };
    const updated = [newTranscription, ...saved].slice(0, 10);
    localStorage.setItem(`transcriptions_${user.id}`, JSON.stringify(updated));
  };

  const getCategoryIcon = (category: string) => {
    const icons: { [key: string]: any } = {
      'Medical': Heart,
      'Emergency': AlertTriangle,
      'Daily Conversation': MessageCircle,
      'Food & Needs': Coffee,
      'Health Related': Pill,
      'Polite Requests': Heart,
      'Mental Health': Brain,
      'Home Use': Home
    };
    return icons[category] || MessageCircle;
  };

  const getCategoryColor = (category: string) => {
    const colors: { [key: string]: string } = {
      'Medical': 'from-[#E74C3C] to-[#C0392B]',
      'Emergency': 'from-[#8E44AD] to-[#9B59B6]',
      'Daily Conversation': 'from-[#2980B9] to-[#3498DB]',
      'Food & Needs': 'from-[#F39C12] to-[#E67E22]',
      'Health Related': 'from-[#27AE60] to-[#2ECC71]',
      'Polite Requests': 'from-[#E91E63] to-[#AD1457]',
      'Mental Health': 'from-[#16A085] to-[#1ABC9C]',
      'Home Use': 'from-[#D35400] to-[#E67E22]'
    };
    return colors[category] || 'from-[#2980B9] to-[#3498DB]';
  };

  return (
    <div className="p-8 bg-gradient-to-br from-[#0B0D10] via-[#1A1D23] to-[#0B0D10] min-h-screen">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-[#E6E6FA] mb-3 drop-shadow-[0_0_15px_rgba(230,230,250,0.8)]">
          🗣️ Assistive Voice & Live Speech
        </h2>
        <p className="text-[#DDA0DD] text-lg font-semibold">Communication tools for mute and deaf users</p>
      </div>

      {/* Settings Button */}
      <div className="mb-6 flex justify-end">
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="bg-gradient-to-r from-[#9370DB] to-[#BA55D3] text-white px-6 py-3 rounded-xl font-bold border-[3px] border-[#FFD60A] flex items-center"
        >
          <Settings className="h-5 w-5 mr-2" />
          Voice Settings
        </button>
      </div>

      {/* Emergency Quick Speak */}
      <div className="mb-8 bg-gradient-to-r from-[#FF4500]/20 to-[#FF6347]/20 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-6 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FF4500]/30">
        <h3 className="text-2xl font-bold text-[#FF4500] mb-4 drop-shadow-[0_0_8px_rgba(255,69,0,0.8)]">🚨 Emergency Quick Speak</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {emergencyPhrases.map((phrase, index) => (
            <button
              key={index}
              onClick={() => speakText(phrase)}
              className="bg-gradient-to-r from-[#FF4500] to-[#FF6347] text-white p-4 rounded-xl font-bold border-[3px] border-[#FFD60A] shadow-[0_0_25px_rgba(255,214,10,0.6)] hover:shadow-[0_0_35px_rgba(255,214,10,0.8)] transition-all duration-300 text-left"
            >
              <AlertTriangle className="h-6 w-6 mb-2" />
              {phrase}
            </button>
          ))}
        </div>
      </div>

      {/* Emotion Quick Buttons */}
      <div className="mb-8 bg-gradient-to-r from-[#9370DB]/20 to-[#BA55D3]/20 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-6 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#9370DB]/30">
        <h3 className="text-2xl font-bold text-[#9370DB] mb-4 drop-shadow-[0_0_8px_rgba(147,112,219,0.8)]">😊 Quick Emotions</h3>
        <div className="grid grid-cols-3 md:grid-cols-6 lg:grid-cols-8 gap-4">
          {[
            { emoji: '😊', text: 'I am happy', color: 'from-[#FFD700] to-[#FFA500]' },
            { emoji: '😢', text: 'I am sad', color: 'from-[#4169E1] to-[#6495ED]' },
            { emoji: '😡', text: 'I am angry', color: 'from-[#FF4500] to-[#FF6347]' },
            { emoji: '😰', text: 'I am scared', color: 'from-[#8E44AD] to-[#9B59B6]' },
            { emoji: '😴', text: 'I am tired', color: 'from-[#2C3E50] to-[#34495E]' },
            { emoji: '🤒', text: 'I feel sick', color: 'from-[#E74C3C] to-[#C0392B]' },
            { emoji: '😋', text: 'I am hungry', color: 'from-[#27AE60] to-[#2ECC71]' },
            { emoji: '🥰', text: 'I love you', color: 'from-[#E91E63] to-[#AD1457]' },
            { emoji: '😕', text: 'I am confused', color: 'from-[#95A5A6] to-[#7F8C8D]' },
            { emoji: '😎', text: 'I am cool', color: 'from-[#3498DB] to-[#2980B9]' },
            { emoji: '🤗', text: 'I want a hug', color: 'from-[#F39C12] to-[#E67E22]' },
            { emoji: '😌', text: 'I am peaceful', color: 'from-[#16A085] to-[#1ABC9C]' },
            { emoji: '😱', text: 'I am shocked', color: 'from-[#9B59B6] to-[#8E44AD]' },
            { emoji: '🤔', text: 'I am thinking', color: 'from-[#34495E] to-[#2C3E50]' },
            { emoji: '😭', text: 'I am crying', color: 'from-[#3498DB] to-[#2980B9]' },
            { emoji: '🥳', text: 'I am excited', color: 'from-[#FF69B4] to-[#FF1493]' }
          ].map((emotion, index) => (
            <button
              key={index}
              onClick={() => speakText(emotion.text)}
              className={`bg-gradient-to-r ${emotion.color} text-white p-4 rounded-xl font-bold border-[3px] border-[#FFD60A] shadow-[0_0_25px_rgba(255,214,10,0.6)] hover:shadow-[0_0_35px_rgba(255,214,10,0.8)] transition-all duration-300 flex flex-col items-center`}
            >
              <span className="text-3xl mb-2">{emotion.emoji}</span>
              <span className="text-xs text-center">{emotion.text}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Text-to-Speech Panel */}
        <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-6 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30">
          <h3 className="text-2xl font-bold text-[#4169E1] mb-6 drop-shadow-[0_0_8px_rgba(65,105,225,0.8)]">🔊 Text to Speech Communication</h3>
          
          {/* Custom Text Input */}
          <div className="mb-6">
            <textarea
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="Type your message here..."
              className={`w-full px-4 py-4 bg-[#0B0D10]/80 border-[3px] border-[#FFD60A] rounded-xl text-[#E6E6FA] placeholder-[#DDA0DD] font-semibold h-32 resize-none shadow-[0_0_15px_rgba(255,214,10,0.4)] text-base`}
            />
            <div className="flex items-center justify-between mt-2">
              <span className="text-[#FFD60A] text-sm font-semibold">{customText.length} characters</span>
              <button
                onClick={() => setCustomText('')}
                className="text-[#FF4500] hover:text-[#FF6347] font-semibold"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Control Buttons */}
          <div className="flex flex-wrap gap-4 mb-6">
            <button
              onClick={() => speakText(customText)}
              disabled={!customText.trim() || isPlaying}
              className="bg-gradient-to-r from-[#00FF00] to-[#32CD32] text-[#0B0D10] px-6 py-3 rounded-xl font-bold border-[3px] border-[#FFD60A] flex items-center disabled:opacity-50"
            >
              <Volume2 className="h-5 w-5 mr-2" />
              Speak Now
            </button>
            
            <button
              onClick={pauseSpeech}
              disabled={!isPlaying}
              className="bg-gradient-to-r from-[#FFD700] to-[#FFA500] text-[#0B0D10] px-6 py-3 rounded-xl font-bold border-[3px] border-[#FFD60A] flex items-center disabled:opacity-50"
            >
              {isPaused ? <Play className="h-5 w-5 mr-2" /> : <Pause className="h-5 w-5 mr-2" />}
              {isPaused ? 'Resume' : 'Pause'}
            </button>
            
            <button
              onClick={() => speakText(customText)}
              disabled={!customText.trim()}
              className="bg-gradient-to-r from-[#9370DB] to-[#BA55D3] text-white px-6 py-3 rounded-xl font-bold border-[3px] border-[#FFD60A] flex items-center disabled:opacity-50"
            >
              <RotateCcw className="h-5 w-5 mr-2" />
              Repeat
            </button>
          </div>

          {/* Predefined Phrases */}
          <div className="mb-6">
            <h4 className="text-xl font-bold text-[#FF1493] mb-4 drop-shadow-[0_0_6px_rgba(255,20,147,0.6)]">📁 Quick Phrases</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              {Object.keys(phraseCategories).map((category) => {
                const Icon = getCategoryIcon(category);
                return (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`p-3 rounded-xl font-bold border-[3px] border-[#FFD60A] transition-all duration-300 ${
                      selectedCategory === category
                        ? `bg-gradient-to-r ${getCategoryColor(category)} text-white shadow-[0_0_20px_rgba(255,214,10,0.6)]`
                        : 'bg-[#0B0D10]/50 text-[#FFD60A] hover:bg-[#FFD60A]/20'
                    }`}
                  >
                    <Icon className="h-5 w-5 mx-auto mb-1" />
                    <div className="text-xs">{category}</div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {phraseCategories[selectedCategory as keyof typeof phraseCategories]?.map((phrase, index) => (
                <button
                  key={index}
                  onClick={() => {
                    speakText(phrase);
                    incrementUsage(phrase);
                  }}
                  className={`w-full text-left p-3 bg-gradient-to-r ${getCategoryColor(selectedCategory)} text-white rounded-xl font-semibold border-[2px] border-[#FFD60A] hover:shadow-[0_0_15px_rgba(255,214,10,0.5)] transition-all duration-300 text-sm`}
                >
                  <Play className="h-4 w-4 inline mr-2" />
                  {phrase}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Phrases */}
          <div>
            <h4 className="text-xl font-bold text-[#00FFFF] mb-4 drop-shadow-[0_0_6px_rgba(0,255,255,0.6)]">➕ My Custom Phrases</h4>
            <div className="mb-4">
              {!showCreateFolder ? (
                <button
                  onClick={() => setShowCreateFolder(true)}
                  className="bg-gradient-to-r from-[#16A085] to-[#1ABC9C] text-white px-4 py-2 rounded-xl font-bold border-[2px] border-[#FFD60A] flex items-center text-sm mb-3"
                >
                  <Folder className="h-4 w-4 mr-2" />
                  Create Folder
                </button>
              ) : (
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Folder name..."
                    className="flex-1 px-3 py-2 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#E6E6FA] placeholder-[#DDA0DD] font-semibold text-sm"
                  />
                  <button
                    onClick={addCustomFolder}
                    className="bg-gradient-to-r from-[#27AE60] to-[#2ECC71] text-white px-4 py-2 rounded-xl font-bold border-[2px] border-[#FFD60A]"
                  >
                    Add
                  </button>
                  <button
                    onClick={() => setShowCreateFolder(false)}
                    className="bg-gradient-to-r from-[#E74C3C] to-[#C0392B] text-white px-4 py-2 rounded-xl font-bold border-[2px] border-[#FFD60A]"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            {customFolders.length > 0 && (
              <div className="mb-4">
                <label className="block text-[#FFD60A] font-semibold mb-2 text-sm">Select Folder:</label>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setSelectedFolder('none')}
                    className={`px-3 py-2 rounded-xl font-bold border-[2px] border-[#FFD60A] text-sm ${
                      selectedFolder === 'none'
                        ? 'bg-gradient-to-r from-[#2980B9] to-[#3498DB] text-white'
                        : 'bg-[#0B0D10]/50 text-[#FFD60A] hover:bg-[#FFD60A]/20'
                    }`}
                  >
                    No Folder
                  </button>
                  {customFolders.map((folder) => (
                    <div key={folder.id} className="flex items-center gap-2">
                      {editingFolder === folder.id ? (
                        <div className="flex items-center gap-2 flex-1">
                          <input
                            type="text"
                            value={editFolderName}
                            onChange={(e) => setEditFolderName(e.target.value)}
                            className="flex-1 px-2 py-1 bg-[#0B0D10]/80 border border-[#FFD60A] rounded text-[#EAEAEA] text-sm"
                          />
                          <button
                            onClick={() => editFolder(folder.id)}
                            className="text-[#00FF00] hover:text-[#32CD32] p-1"
                          >
                            ✓
                          </button>
                          <button
                            onClick={() => {
                              setEditingFolder(null);
                              setEditFolderName('');
                            }}
                            className="text-[#FF4500] hover:text-[#FF6347] p-1"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => {
                              setSelectedFolder(folder.id);
                              loadFolderPhrases(folder.id);
                            }}
                            className={`px-3 py-2 rounded-xl font-bold border-[2px] border-[#FFD60A] text-sm ${
                              selectedFolder === folder.id
                                ? 'bg-gradient-to-r from-[#2980B9] to-[#3498DB] text-white'
                                : 'bg-[#0B0D10]/50 text-[#FFD60A] hover:bg-[#FFD60A]/20'
                            }`}
                          >
                            <Folder className="h-4 w-4 inline mr-1" />
                            {folder.folder_name}
                          </button>
                          <button
                            onClick={() => {
                              setEditingFolder(folder.id);
                              setEditFolderName(folder.folder_name);
                            }}
                            className="text-[#FFD60A] hover:text-[#FFC857] p-1"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => deleteFolder(folder.id)}
                            className="text-[#FF4500] hover:text-[#FF6347] p-1"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={newPhrase}
                onChange={(e) => setNewPhrase(e.target.value)}
                placeholder="Add new phrase..."
                className="flex-1 px-4 py-3 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#E6E6FA] placeholder-[#DDA0DD] font-semibold"
              />
              <button
                onClick={addCustomPhrase}
                className="bg-gradient-to-r from-[#00FFFF] to-[#40E0D0] text-[#0B0D10] px-6 py-3 rounded-xl font-bold border-[3px] border-[#FFD60A] flex items-center"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto">
              {selectedFolder !== 'none' && folderPhrases.length > 0 ? (
                folderPhrases.map((phrase) => (
                  <div key={phrase.id} className="flex items-center gap-2">
                    {editingPhrase === phrase.id ? (
                      <div className="flex items-center gap-2 flex-1">
                        <input
                          type="text"
                          value={editPhraseText}
                          onChange={(e) => setEditPhraseText(e.target.value)}
                          className="flex-1 px-3 py-2 bg-[#0B0D10]/80 border border-[#FFD60A] rounded text-[#EAEAEA]"
                        />
                        <button
                          onClick={() => editPhrase(phrase.id)}
                          className="text-[#00FF00] hover:text-[#32CD32] p-2"
                        >
                          ✓
                        </button>
                        <button
                          onClick={() => {
                            setEditingPhrase(null);
                            setEditPhraseText('');
                          }}
                          className="text-[#FF4500] hover:text-[#FF6347] p-2"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={() => speakText(phrase.phrase_text)}
                          className="flex-1 text-left p-3 bg-gradient-to-r from-[#00FFFF]/20 to-[#40E0D0]/20 text-[#00FFFF] rounded-xl font-semibold border-[2px] border-[#FFD60A] hover:bg-[#00FFFF]/30 transition-all duration-300"
                        >
                          <Play className="h-4 w-4 inline mr-2" />
                          {phrase.phrase_text}
                        </button>
                        <button
                          onClick={() => {
                            setEditingPhrase(phrase.id);
                            setEditPhraseText(phrase.phrase_text);
                          }}
                          className="text-[#FFD60A] hover:text-[#FFC857] p-2"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => deleteCustomPhrase(phrase.id)}
                          className="text-[#FF4500] hover:text-[#FF6347] p-2"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-[#DDA0DD]">
                  {selectedFolder === 'none' ? 'Select a folder to view phrases' : 'No phrases in this folder'}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Speech-to-Text Panel */}
        <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-6 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30">
          <h3 className="text-2xl font-bold text-[#FF4500] mb-6 drop-shadow-[0_0_8px_rgba(255,69,0,0.8)]">🎙️ Live Speech to Text</h3>
          
          {/* Control Buttons */}
          <div className="flex gap-4 mb-6">
            <button
              onClick={startListening}
              disabled={isListening}
              className="bg-gradient-to-r from-[#00FF00] to-[#32CD32] text-[#0B0D10] px-6 py-3 rounded-xl font-bold border-[3px] border-[#FFD60A] flex items-center disabled:opacity-50"
            >
              <Mic className="h-5 w-5 mr-2" />
              Start Listening
            </button>
            
            <button
              onClick={stopListening}
              disabled={!isListening}
              className="bg-gradient-to-r from-[#FF4500] to-[#FF6347] text-white px-6 py-3 rounded-xl font-bold border-[3px] border-[#FFD60A] flex items-center disabled:opacity-50"
            >
              <MicOff className="h-5 w-5 mr-2" />
              Stop Listening
            </button>
          </div>

          {/* Live Status */}
          {isListening && (
            <div className="mb-4 p-4 bg-gradient-to-r from-[#00FF00]/20 to-[#32CD32]/20 border-[2px] border-[#00FF00] rounded-xl">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-[#00FF00] rounded-full animate-pulse mr-3"></div>
                <span className="text-[#00FF00] font-bold">🎙️ Listening... Speak now</span>
              </div>
            </div>
          )}

          {/* Transcription Display */}
          <div className="mb-6">
            <div className={`min-h-64 max-h-96 overflow-y-auto p-4 bg-[#0B0D10]/80 border-[3px] border-[#FFD60A] rounded-xl text-base`}>
              {transcription ? (
                <div className="text-[#00FF00] font-semibold leading-relaxed">
                  {transcription.split(' ').map((word, index) => (
                    <span
                      key={index}
                      className={`${
                        ['help', 'emergency', 'pain', 'doctor', 'urgent'].some(keyword => 
                          word.toLowerCase().includes(keyword)
                        ) ? 'bg-[#FFFF00] text-[#0B0D10] px-1 rounded' : ''
                      }`}
                    >
                      {word}{' '}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-[#DDA0DD] text-center py-12">
                  <Mic className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>Transcribed speech will appear here...</p>
                  <p className="text-sm mt-2">Click "Start Listening" to begin</p>
                </div>
              )}
            </div>
          </div>

          {/* Transcription Actions */}
          <div className="flex gap-4 mb-6">
            <button
              onClick={copyTranscription}
              disabled={!transcription}
              className="bg-gradient-to-r from-[#9370DB] to-[#BA55D3] text-white px-6 py-3 rounded-xl font-bold border-[3px] border-[#FFD60A] flex items-center disabled:opacity-50"
            >
              <Copy className="h-5 w-5 mr-2" />
              Copy Text
            </button>
            
            <button
              onClick={saveTranscription}
              disabled={!transcription}
              className="bg-gradient-to-r from-[#FFD700] to-[#FFA500] text-[#0B0D10] px-6 py-3 rounded-xl font-bold border-[3px] border-[#FFD60A] flex items-center disabled:opacity-50"
            >
              <Save className="h-5 w-5 mr-2" />
              Save
            </button>
            
            <button
              onClick={() => setTranscription('')}
              disabled={!transcription}
              className="bg-gradient-to-r from-[#FF4500] to-[#FF6347] text-white px-6 py-3 rounded-xl font-bold border-[3px] border-[#FFD60A] flex items-center disabled:opacity-50"
            >
              <Trash2 className="h-5 w-5 mr-2" />
              Clear
            </button>
          </div>

          {/* Timestamp Info */}
          {transcription && (
            <div className="text-[#FFD60A] text-sm font-semibold">
              📅 Last updated: {new Date().toLocaleTimeString()}
            </div>
          )}
        </div>
      </div>

      {/* Voice Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-8 max-w-md w-full mx-4 shadow-[0_0_35px_rgba(255,214,10,0.6)]">
            <h3 className="text-2xl font-bold text-[#9370DB] mb-6">🎛️ Voice Settings</h3>
            
            <div className="space-y-6">
              <div>
                <label className="block text-[#FFD60A] font-semibold mb-2">Voice Type</label>
                <div className="flex gap-4">
                  <button
                    onClick={() => setVoiceSettings({...voiceSettings, voice: 'female'})}
                    className={`flex-1 py-3 rounded-xl font-bold border-[3px] border-[#FFD60A] ${
                      voiceSettings.voice === 'female' 
                        ? 'bg-gradient-to-r from-[#FF1493] to-[#FF69B4] text-white' 
                        : 'bg-[#0B0D10]/50 text-[#FFD60A]'
                    }`}
                  >
                    Female
                  </button>
                  <button
                    onClick={() => setVoiceSettings({...voiceSettings, voice: 'male'})}
                    className={`flex-1 py-3 rounded-xl font-bold border-[3px] border-[#FFD60A] ${
                      voiceSettings.voice === 'male' 
                        ? 'bg-gradient-to-r from-[#4169E1] to-[#6495ED] text-white' 
                        : 'bg-[#0B0D10]/50 text-[#FFD60A]'
                    }`}
                  >
                    Male
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[#FFD60A] font-semibold mb-2">Speed: {voiceSettings.rate.toFixed(1)}x</label>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={voiceSettings.rate}
                  onChange={(e) => setVoiceSettings({...voiceSettings, rate: parseFloat(e.target.value)})}
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-[#FFD60A] font-semibold mb-2">Pitch: {voiceSettings.pitch.toFixed(1)}</label>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={voiceSettings.pitch}
                  onChange={(e) => setVoiceSettings({...voiceSettings, pitch: parseFloat(e.target.value)})}
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-[#FFD60A] font-semibold mb-2">Volume: {Math.round(voiceSettings.volume * 100)}%</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={voiceSettings.volume}
                  onChange={(e) => setVoiceSettings({...voiceSettings, volume: parseFloat(e.target.value)})}
                  className="w-full"
                />
              </div>
            </div>

            <div className="flex gap-4 mt-8">
              <button
                onClick={() => setShowSettings(false)}
                className="flex-1 bg-gradient-to-r from-[#FF4500] to-[#FF6347] text-white py-3 rounded-xl font-bold border-[3px] border-[#FFD60A]"
              >
                Close
              </button>
              <button
                onClick={() => speakText("This is a test of the voice settings")}
                className="flex-1 bg-gradient-to-r from-[#00FF00] to-[#32CD32] text-[#0B0D10] py-3 rounded-xl font-bold border-[3px] border-[#FFD60A]"
              >
                Test Voice
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AssistiveVoice;
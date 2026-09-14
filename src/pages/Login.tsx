import { useState, useEffect } from 'react';
import { Mic, Mail, Lock, User, Stethoscope } from 'lucide-react';
import { voiceService } from '../services/voiceService';
import { supabase } from '../lib/supabase';
import { useNavigate } from '../hooks/useNavigate';

export default function Login() {
  const [isListening, setIsListening] = useState(false);
  const [status, setStatus] = useState('');
  const [voiceName, setVoiceName] = useState('');
  const [loginMode, setLoginMode] = useState<'voice' | 'email'>('voice');
  const [userType, setUserType] = useState<'patient' | 'doctor'>('patient');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    voiceService.speak('Welcome to Voice Patient Monitoring System. Please choose your login method.');
  }, []);

  const handleVoiceLogin = async () => {
    if (!isListening) {
      setIsListening(true);
      setStatus('Listening...');

      try {
        await voiceService.speak('Voice recognition started. Please say your unique name.');
        const transcript = await voiceService.startListening();
        setVoiceName(transcript);
        setStatus(`Heard: ${transcript}`);
        await voiceService.speak(`Voice recognized. Logging you in.`);

        const { data: users, error } = await supabase
          .from('users')
          .select('*')
          .ilike('voice_login_name', transcript)
          .maybeSingle();

        if (error || !users) {
          await voiceService.speak('Voice name not recognized. Please try again.');
          setStatus('Voice name not found');
          setIsListening(false);
          setVoiceName('');
          return;
        }

        const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({
          email: `${users.voice_login_name}@voicelogin.app`,
          password: users.voice_login_name,
        });

        if (signInError) {
          await voiceService.speak('Login failed. Please try again.');
          setStatus('Login failed');
          setIsListening(false);
          return;
        }

        await voiceService.speak(`You are successfully logged into the system. Welcome ${users.full_name}.`);

        if (users.role === 'patient') {
          navigate('/patient-dashboard');
        } else {
          navigate('/doctor-dashboard');
        }
      } catch (error) {
        console.error('Voice login error:', error);
        await voiceService.speak('An error occurred. Please try again.');
        setStatus('Error occurred');
        setIsListening(false);
      }
    } else {
      voiceService.stopListening();
      setIsListening(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        alert('Login failed: ' + signInError.message);
        setLoading(false);
        return;
      }

      const { data: users, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', authData.user?.id)
        .single();

      if (userError || !users) {
        alert('User profile not found');
        setLoading(false);
        return;
      }

      if (users.role === 'patient') {
        navigate('/patient-dashboard');
      } else {
        navigate('/doctor-dashboard');
      }
    } catch (error) {
      console.error('Email login error:', error);
      alert('An error occurred during login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen" style={{
      background: 'linear-gradient(135deg, #0F172A, #1E293B, #334155)'
    }}>
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <img 
              src="/prism.jpeg" 
              alt="PRISM Logo" 
              className="w-32 h-32 object-cover rounded-xl border-2 border-[#FFD60A] shadow-[0_0_15px_rgba(255,214,10,0.4)]"
            />
          </div>
          <h1 className="text-5xl md:text-6xl font-bold mb-4" style={{
            background: 'linear-gradient(135deg, #3B82F6, #06B6D4)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            filter: 'drop-shadow(0 0 25px rgba(59, 130, 246, 0.8))',
            textShadow: '0 0 35px rgba(6, 182, 212, 0.6)'
          }}>
            HealthConnect Portal
          </h1>
          <p className="text-2xl md:text-3xl" style={{
            background: 'linear-gradient(135deg, #10B981, #34D399)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>
            Secure Healthcare Management System
          </p>
        </div>

        {/* Login Mode Toggle */}
        <div className="mb-8 rounded-2xl p-6" style={{
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          border: '3px solid #3B82F6',
          boxShadow: '0 0 35px rgba(59, 130, 246, 0.5)'
        }}>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <button
              onClick={() => setLoginMode('voice')}
              className={`px-6 py-4 rounded-xl flex items-center justify-center transition-all duration-300 ${
                loginMode === 'voice'
                  ? 'border-3 border-[#FFD60A]'
                  : 'border-2 border-gray-600'
              }`}
              style={{
                background: loginMode === 'voice' 
                  ? 'linear-gradient(135deg, #3B82F6, #1D4ED8)' 
                  : 'rgba(30, 41, 59, 0.8)',
                color: '#FFFFFF',
                border: loginMode === 'voice' ? '2px solid #06B6D4' : '2px solid #64748B'
              }}
            >
              <Mic className="h-6 w-6 mr-3" />
              Voice Login
            </button>
            <button
              onClick={() => setLoginMode('email')}
              className={`px-6 py-4 rounded-xl flex items-center justify-center transition-all duration-300 ${
                loginMode === 'email'
                  ? 'border-3 border-[#FFD60A]'
                  : 'border-2 border-gray-600'
              }`}
              style={{
                background: loginMode === 'email' 
                  ? 'linear-gradient(135deg, #10B981, #059669)' 
                  : 'rgba(30, 41, 59, 0.8)',
                color: '#FFFFFF',
                border: loginMode === 'email' ? '2px solid #34D399' : '2px solid #64748B'
              }}
            >
              <Mail className="h-6 w-6 mr-3" />
              Email Login
            </button>
          </div>

          {/* User Type Selection */}
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => setUserType('patient')}
              className={`px-6 py-4 rounded-xl flex items-center justify-center transition-all duration-300 ${
                userType === 'patient'
                  ? 'border-3 border-[#FFD60A]'
                  : 'border-2 border-gray-600'
              }`}
              style={{
                background: userType === 'patient' 
                  ? 'linear-gradient(135deg, #3B82F6, #1D4ED8)' 
                  : 'rgba(30, 41, 59, 0.8)',
                color: '#FFFFFF',
                border: userType === 'patient' ? '2px solid #06B6D4' : '2px solid #64748B'
              }}
            >
              <User className="h-6 w-6 mr-3" />
              Patient
            </button>
            <button
              onClick={() => setUserType('doctor')}
              className={`px-6 py-4 rounded-xl flex items-center justify-center transition-all duration-300 ${
                userType === 'doctor'
                  ? 'border-3 border-[#FFD60A]'
                  : 'border-2 border-gray-600'
              }`}
              style={{
                background: userType === 'doctor' 
                  ? 'linear-gradient(135deg, #10B981, #059669)' 
                  : 'rgba(30, 41, 59, 0.8)',
                color: '#FFFFFF',
                border: userType === 'doctor' ? '2px solid #34D399' : '2px solid #64748B'
              }}
            >
              <Stethoscope className="h-6 w-6 mr-3" />
              Doctor
            </button>
          </div>
        </div>

        {/* Login Forms */}
        {loginMode === 'voice' ? (
          <div className="text-center">
            <button
              onClick={handleVoiceLogin}
              className={`w-64 h-64 md:w-80 md:h-80 rounded-full flex flex-col items-center justify-center transition-all duration-300 ${
                isListening
                  ? 'scale-110 animate-pulse'
                  : ''
              }`}
              style={{
                background: isListening
                  ? 'linear-gradient(135deg, #FF0000, #DC143C)'
                  : 'linear-gradient(135deg, #8A2BE2, #9370DB)',
                border: '4px solid #FFD60A',
                boxShadow: isListening
                  ? '0 0 50px rgba(255, 0, 0, 0.8)'
                  : '0 0 40px rgba(138, 43, 226, 0.6)',
                color: '#FFFFFF'
              }}
            >
              <Mic size={120} strokeWidth={2} />
              <span className="text-2xl font-bold mt-4">
                {isListening ? 'Listening...' : 'Tap to Speak'}
              </span>
            </button>

            {status && (
              <div className="mt-8 text-2xl" style={{
                background: 'linear-gradient(135deg, #00FFFF, #40E0D0)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}>
                {status}
              </div>
            )}

            {voiceName && (
              <div className="mt-4 text-xl" style={{
                background: 'linear-gradient(135deg, #32CD32, #00FF00)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}>
                Voice: {voiceName}
              </div>
            )}
          </div>
        ) : (
          <div className="w-full max-w-md">
            <div className="rounded-2xl p-8" style={{
              backgroundColor: 'rgba(15, 23, 42, 0.95)',
              border: '3px solid #3B82F6',
              boxShadow: '0 0 35px rgba(59, 130, 246, 0.5)'
            }}>
              <h3 className="text-2xl font-bold mb-6 text-center" style={{
                background: 'linear-gradient(135deg, #3B82F6, #06B6D4)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}>
                {userType === 'patient' ? 'Patient' : 'Doctor'} Email Login
              </h3>
              
              <form onSubmit={handleEmailLogin} className="space-y-6">
                <div>
                  <label className="block text-lg font-bold mb-3" style={{
                    background: 'linear-gradient(135deg, #3B82F6, #1D4ED8)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}>
                    <Mail className="inline h-5 w-5 mr-2" style={{ color: '#3B82F6' }} />
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-4 text-lg rounded-xl"
                    style={{
                      backgroundColor: 'rgba(30, 41, 59, 0.9)',
                      border: '3px solid #3B82F6',
                      color: '#F1F5F9',
                      boxShadow: '0 0 20px rgba(59, 130, 246, 0.3)'
                    }}
                    placeholder="Enter your email address"
                  />
                </div>

                <div>
                  <label className="block text-lg font-bold mb-3" style={{
                    background: 'linear-gradient(135deg, #10B981, #059669)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}>
                    <Lock className="inline h-5 w-5 mr-2" style={{ color: '#10B981' }} />
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-4 text-lg rounded-xl"
                    style={{
                      backgroundColor: 'rgba(30, 41, 59, 0.9)',
                      border: '3px solid #10B981',
                      color: '#F1F5F9',
                      boxShadow: '0 0 20px rgba(16, 185, 129, 0.3)'
                    }}
                    placeholder="Enter your password"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 rounded-xl text-xl font-bold transition-all duration-300"
                  style={{
                    background: loading 
                      ? 'rgba(100, 100, 100, 0.5)' 
                      : 'linear-gradient(135deg, #3B82F6, #1D4ED8)',
                    color: '#FFFFFF',
                    border: '3px solid #06B6D4',
                    boxShadow: '0 0 35px rgba(59, 130, 246, 0.6)'
                  }}
                >
                  {loading ? 'Signing In...' : `Sign In as ${userType === 'patient' ? 'Patient' : 'Doctor'}`}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Create Account Button */}
        <div className="mt-12">
          <button
            onClick={() => navigate('/create-account')}
            className="px-8 py-4 rounded-xl text-xl font-bold transition-all duration-300"
            style={{
              background: 'linear-gradient(135deg, #10B981, #059669)',
              color: '#FFFFFF',
              border: '3px solid #34D399',
              boxShadow: '0 0 35px rgba(16, 185, 129, 0.6)'
            }}
          >
            Create New Account
          </button>
        </div>
      </div>
    </div>
  );
}

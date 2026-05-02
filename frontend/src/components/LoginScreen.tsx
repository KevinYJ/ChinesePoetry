import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User } from '../types';
import { api } from '../api/client';
import { Check, ArrowRight, Star } from 'lucide-react';

interface LoginScreenProps {
    onLogin: (user: User, rememberMe: boolean) => void;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
    const [isRegistering, setIsRegistering] = useState(false);
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [selectedRole, setSelectedRole] = useState<'dad' | 'mom' | 'grandpa' | 'grandma'>('dad');
    const [rememberMe, setRememberMe] = useState(false);
    const [error, setError] = useState('');

    const roles = [
        { value: 'dad', label: '爸爸', emoji: '👨' },
        { value: 'mom', label: '妈妈', emoji: '👩' },
        { value: 'grandpa', label: '爷爷', emoji: '👴' },
        { value: 'grandma', label: '奶奶', emoji: '👵' }
    ];

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        try {
            let user: User;
            if (isRegistering) {
                user = await api.register(name, password, selectedRole);
            } else {
                user = await api.login(name, password);
            }
            onLogin(user, rememberMe);
        } catch (err: any) {
            setError(err.message || 'Authentication failed');
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(180deg, #89f7fe 0%, #66a6ff 100%)', // Sunny Sky Blue
            fontFamily: '"Noto Serif SC", "Songti SC", serif',
            position: 'relative',
            overflow: 'hidden'
        }}>
            {/* Background Decorations (Clouds/Sun) */}
            <div style={{ position: 'absolute', top: '10%', right: '10%', animation: 'float 6s ease-in-out infinite' }}>
                <Star size={64} fill="#FFD700" color="#FFA500" strokeWidth={2} />
            </div>
            <div style={{ position: 'absolute', bottom: '15%', left: '5%', opacity: 0.6, animation: 'float 8s ease-in-out infinite reverse' }}>
                <div style={{ width: '100px', height: '100px', background: 'rgba(255,255,255,0.4)', borderRadius: '50%' }}></div>
            </div>

            <style>
                {`
                @keyframes float {
                    0% { transform: translateY(0px); }
                    50% { transform: translateY(-20px); }
                    100% { transform: translateY(0px); }
                }
                .kid-card {
                    background: rgba(255, 255, 255, 0.9);
                    border: 4px solid #fff;
                    box-shadow: 0 10px 25px rgba(0,0,0,0.1), 0 4px 0px rgba(0,0,0,0.05);
                    border-radius: 40px;
                }
                .kid-input {
                    background: #f0f7ff;
                    border: 2px solid #dde7f0;
                    color: #555;
                    transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
                }
                .kid-input:focus {
                    background: #fff;
                    border-color: #66a6ff;
                    transform: scale(1.02);
                    outline: none;
                    box-shadow: 0 4px 12px rgba(102, 166, 255, 0.2);
                }
                .kid-input::placeholder {
                    color: #aab;
                }
                `}
            </style>

            <motion.div
                initial={{ opacity: 0, scale: 0.8, y: 50 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                className="kid-card"
                style={{
                    width: '100%',
                    maxWidth: '400px',
                    padding: '3rem 2rem',
                    textAlign: 'center',
                    position: 'relative',
                    zIndex: 10
                }}
            >
                <div style={{ marginBottom: '2rem' }}>
                    <motion.h1
                        key={isRegistering ? 'reg' : 'log'}
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        style={{
                            fontSize: '2.8rem',
                            fontWeight: '800',
                            color: '#2c3e50',
                            margin: 0,
                            letterSpacing: '1px',
                            textShadow: '2px 2px 0px #e0e7ff'
                        }}
                    >
                        {isRegistering ? '加入诗社' : '诗词乐园'}
                    </motion.h1>
                    <p style={{
                        marginTop: '0.5rem',
                        color: '#7f8c8d',
                        fontSize: '1.1rem',
                        fontFamily: 'system-ui, sans-serif',
                        fontWeight: '500'
                    }}>
                        {isRegistering ? '开启一段奇妙的诗词之旅！' : '欢迎回来，一起快乐读诗！'}
                    </p>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                    <AnimatePresence mode='wait'>
                        {isRegistering && (
                            <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                style={{ overflow: 'hidden' }}
                            >
                                <div style={{ fontSize: '1rem', marginBottom: '10px', color: '#666', fontWeight: 'bold', textAlign: 'left', marginLeft: '8px' }}>我是...</div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '10px', padding: '0 4px' }}>
                                    {roles.map(role => (
                                        <motion.button
                                            whileHover={{ scale: 1.05, rotate: [-1, 1, -1, 0] }}
                                            whileTap={{ scale: 0.95 }}
                                            key={role.value}
                                            type="button"
                                            onClick={() => setSelectedRole(role.value as any)}
                                            style={{
                                                padding: '12px',
                                                borderRadius: '20px',
                                                border: selectedRole === role.value ? '3px solid #66a6ff' : '2px solid #eee',
                                                background: selectedRole === role.value ? '#e6f0ff' : '#fff',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '8px',
                                                color: '#333',
                                                boxShadow: selectedRole === role.value ? '0 4px 0 #b3d1ff' : '0 4px 0 #eee',
                                                transform: selectedRole === role.value ? 'translateY(2px)' : 'none',
                                                transition: 'background 0.2s',
                                            }}
                                        >
                                            <span style={{ fontSize: '1.6rem' }}>{role.emoji}</span>
                                            <span style={{ fontWeight: 'bold', fontSize: '1rem' }}>{role.label}</span>
                                        </motion.button>
                                    ))}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <input
                        type="text"
                        placeholder="你的名字"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        className="kid-input"
                        style={{ padding: '16px 20px', borderRadius: '25px', fontSize: '1.1rem', width: '100%', boxSizing: 'border-box' }}
                    />
                    <input
                        type="password"
                        placeholder="秘密口令"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        className="kid-input"
                        style={{ padding: '16px 20px', borderRadius: '25px', fontSize: '1.1rem', width: '100%', boxSizing: 'border-box' }}
                    />

                    <div style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', marginLeft: '10px' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '1rem', color: '#666', fontWeight: '500' }}>
                            <div
                                onClick={() => setRememberMe(!rememberMe)}
                                style={{
                                    width: '24px', height: '24px',
                                    borderRadius: '8px',
                                    border: '2px solid #ddd',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    background: rememberMe ? '#66a6ff' : '#fff',
                                    borderColor: rememberMe ? '#66a6ff' : '#ddd',
                                    transition: 'all 0.2s'
                                }}
                            >
                                {rememberMe && <Check size={18} color="white" strokeWidth={4} />}
                            </div>
                            记住我
                        </label>
                    </div>

                    {error && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            style={{ color: '#ff6b6b', fontWeight: 'bold', background: '#fff0f0', padding: '10px', borderRadius: '15px' }}
                        >
                            {error}
                        </motion.div>
                    )}

                    <motion.button
                        whileHover={{ scale: 1.03, boxShadow: '0 8px 20px rgba(102, 166, 255, 0.4)' }}
                        whileTap={{ scale: 0.95 }}
                        type="submit"
                        style={{
                            padding: '16px',
                            borderRadius: '30px',
                            border: 'none',
                            background: 'linear-gradient(90deg, #66a6ff, #89f7fe)',
                            color: 'white',
                            fontWeight: '900',
                            fontSize: '1.3rem',
                            cursor: 'pointer',
                            marginTop: '0.5rem',
                            boxShadow: '0 4px 15px rgba(102, 166, 255, 0.3)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '10px'
                        }}
                    >
                        {isRegistering ? '开始探险' : '进入乐园'}
                        <div style={{ background: 'rgba(255,255,255,0.3)', borderRadius: '50%', padding: '4px' }}>
                            <ArrowRight size={24} />
                        </div>
                    </motion.button>
                </form>

                <div style={{ marginTop: '1.5rem', fontSize: '1rem', color: '#888' }}>
                    {isRegistering ? "已经有通行证了？" : "还没有通行证？"}{' '}
                    <button
                        onClick={() => setIsRegistering(!isRegistering)}
                        style={{
                            background: 'none',
                            border: 'none',
                            color: '#66a6ff',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            padding: '5px 10px',
                            borderRadius: '10px'
                        }}
                    >
                        {isRegistering ? '去登录' : '去注册'}
                    </button>
                </div>

            </motion.div>
        </div>
    );
};

export default LoginScreen;

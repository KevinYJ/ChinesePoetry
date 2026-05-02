import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, User as UserIcon, Trash2 } from 'lucide-react';
import { User } from '../types';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import ChildProgressView from './ChildProgressView';

interface FamilyManagerProps {
    parentId: string;
}

const FamilyManager: React.FC<FamilyManagerProps> = ({ parentId }) => {
    const { switchProfile, activeProfile, currentUser } = useApp();
    const [children, setChildren] = useState<any[]>([]);
    const [isAdding, setIsAdding] = useState(false);
    const [newName, setNewName] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [newNickname, setNewNickname] = useState('');
    const [newGender, setNewGender] = useState<'boy' | 'girl' | ''>('');
    const [viewingChild, setViewingChild] = useState<any | null>(null);

    useEffect(() => {
        loadChildren();
    }, [parentId]);

    const loadChildren = async () => {
        try {
            const data = await api.getChildren(parentId);
            setChildren(data);
        } catch (e) {
            console.error(e);
        }
    };

    const handleAddChild = async () => {
        if (!newName.trim() || !newPassword.trim()) {
            alert("账号和密码不能为空");
            return;
        }
        if (!newGender) {
            alert("请选择性别");
            return;
        }
        try {
            await api.createChild(parentId, newName, newPassword, '', newNickname, newGender as 'boy' | 'girl');
            setNewName('');
            setNewPassword('');
            setNewNickname('');
            setNewGender('');
            setIsAdding(false);
            loadChildren();
        } catch (e: any) {
            console.error(e);
            alert(e.message || "Failed to add child");
        }
    };

    const handleDeleteChild = async (e: React.MouseEvent, childId: string, name: string) => {
        e.stopPropagation(); // Prevent opening child view
        if (window.confirm(`确定要删除 ${name} 的资料吗？此操作无法撤销。`)) {
            try {
                await api.deleteChild(parentId, childId);
                loadChildren();
            } catch (err) {
                console.error("Failed to delete child", err);
                alert("Failed to delete child");
            }
        }
    };

    return (
        <div style={{ background: '#fff', padding: '1.5rem', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', marginBottom: '2rem' }}>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.2rem', marginBottom: '1rem' }}>
                <UserIcon size={20} /> 家庭管理
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '15px' }}>
                {/* Parent Profile Card */}
                <motion.div
                    whileHover={{ scale: 1.02 }}
                    onClick={() => currentUser && switchProfile(currentUser.id)}
                    style={{
                        padding: '1rem', border: activeProfile?.id === currentUser?.id ? '2px solid #3498db' : '1px solid #eee',
                        borderRadius: '12px', cursor: 'pointer', textAlign: 'center'
                    }}
                >
                    <div style={{ fontSize: '2rem' }}>{currentUser?.avatar}</div>
                    <div style={{ fontWeight: 'bold' }}>您 (家长)</div>
                </motion.div>

                {/* Children Cards */}
                {children.map(child => (
                    <motion.div
                        key={child.id}
                        whileHover={{ scale: 1.02 }}
                        onClick={() => setViewingChild(child)}
                        style={{
                            padding: '1rem', border: '1px solid #eee', position: 'relative',
                            borderRadius: '12px', cursor: 'pointer', textAlign: 'center', background: '#f9f9f9'
                        }}
                    >
                        <button
                            onClick={(e) => handleDeleteChild(e, child.id, child.name)}
                            style={{
                                position: 'absolute', top: '5px', right: '5px',
                                background: 'transparent', border: 'none', color: '#ff6b6b',
                                opacity: 0.6, cursor: 'pointer', padding: '5px'
                            }}
                            title="Delete Profile"
                        >
                            <Trash2 size={16} />
                        </button>

                        <div style={{ fontSize: '2rem' }}>{child.avatar}</div>
                        <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>
                            {child.nickname ? `${child.nickname} (${child.name})` : child.name}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#666' }}>
                            已学: {child.learningCount || 0} 首
                        </div>
                    </motion.div>
                ))}

                {/* Add Child Button (Limit 3) */}
                {children.length < 3 && (
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        onClick={() => setIsAdding(true)}
                        style={{
                            padding: '1rem', border: '2px dashed #ddd', borderRadius: '12px',
                            cursor: 'pointer', background: 'transparent', color: '#999', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
                        }}
                    >
                        <Plus size={24} />
                        <div>添加孩子</div>
                    </motion.button>
                )}
            </div>

            {/* Add Child Form */}
            {isAdding && (
                <motion.div
                    initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                    style={{ marginTop: '1rem', background: '#f0f2f5', padding: '1rem', borderRadius: '8px' }}
                >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <input
                            autoFocus
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder="用户名 (登录用)"
                            style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                        />
                        <input
                            value={newNickname}
                            onChange={(e) => setNewNickname(e.target.value)}
                            placeholder="呢称 (显示用)"
                            style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                        />
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                <input
                                    type="radio"
                                    name="gender"
                                    value="boy"
                                    checked={newGender === 'boy'}
                                    onChange={() => setNewGender('boy')}
                                /> 男孩 👦
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                <input
                                    type="radio"
                                    name="gender"
                                    value="girl"
                                    checked={newGender === 'girl'}
                                    onChange={() => setNewGender('girl')}
                                /> 女孩 👧
                            </label>
                        </div>
                        <input
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="密码"
                            style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddChild()}
                        />
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button
                                onClick={handleAddChild}
                                style={{ flex: 1, padding: '8px 16px', background: '#3498db', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                            >
                                创建
                            </button>
                            <button
                                onClick={() => setIsAdding(false)}
                                style={{ padding: '8px', background: 'none', border: 'none', color: '#666', cursor: 'pointer' }}
                            >
                                取消
                            </button>
                        </div>
                    </div>
                </motion.div>
            )}

            {viewingChild && (
                <ChildProgressView
                    child={viewingChild}
                    onClose={() => setViewingChild(null)}
                />
            )}
        </div>
    );
};

export default FamilyManager;

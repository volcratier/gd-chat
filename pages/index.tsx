import React, { useState, useEffect, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ujhbugmvwqhpwkmxneqf.supabase.co'; 
const SUPABASE_ANON_KEY = 'sb_publishable_BPlP34vztJeAJQpetiE0Jg_UhAami4I';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

type Message = {
  id: string;
  username: string;
  user_id: string;
  content: string;
  timestamp: string;
};

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [username, setUsername] = useState('');
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedName = localStorage.getItem('chat-username');
    if (savedName) setUsername(savedName);

    const fetchMessages = async () => {
      const { data } = await supabase.from('messages').select('*').order('timestamp', { ascending: true }).limit(50);
      if (data) setMessages(data as Message[]);
    };
    fetchMessages();

    const channel = supabase.channel('realtime_messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        setMessages((prev) => [...prev, payload.new as Message]);
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const generateId = (name: string) => {
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return Math.abs(hash).toString(16).substring(0, 4);
  };

  const handleSendMessage = async () => {
    if (!input.trim()) return;
    const displayName = username.trim() || '名無しさん';
    const { error } = await supabase.from('messages').insert([{ username: displayName, user_id: generateId(displayName), content: input }]);
    if (!error) { setInput(''); if (username.trim()) localStorage.setItem('chat-username', username); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: '#ffffff', color: '#334155', fontFamily: '"Helvetica Neue", Arial, "Hiragino Kaku Gothic ProN", "Hiragino Sans", sans-serif', overflow: 'hidden' }}>
      
      {/* 1. スリム・ヘッダー：ブログのデザインを邪魔しない軽快なデザイン */}
      <div style={{ padding: '12px 16px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
        <h1 style={{ fontSize: '18px', fontWeight: '900', color: '#0f172a', margin: 0, letterSpacing: '-0.025em' }}>GD CHAT</h1>
        <p style={{ fontSize: '11px', color: '#64748b', margin: '2px 0 0 0', fontWeight: '500' }}>お気軽に投稿してください</p>
      </div>

      {/* 2. チャットログ：サイドバーに合わせた最適な余白設定 */}
      <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: '20px', scrollBehavior: 'smooth' }}>
        {messages.length === 0 && (
          <p style={{ textAlign: 'center', color: '#cbd5e1', fontSize: '13px', marginTop: '20px' }}>まだ投稿がありません</p>
        )}
        {messages.map((msg) => (
          <div key={msg.id} style={{ borderLeft: '3px solid #f1f5f9', paddingLeft: '12px', transition: 'all 0.2s' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <span style={{ fontWeight: '800', color: '#1e293b', fontSize: '14px' }}>{msg.username}</span>
              <span style={{ fontSize: '10px', color: '#94a3b8', backgroundColor: '#f1f5f9', padding: '1px 4px', borderRadius: '3px' }}>@{msg.user_id}</span>
              <span style={{ fontSize: '10px', color: '#cbd5e1' }}>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <div style={{ fontSize: '14px', color: '#334155', lineHeight: '1.5', whiteSpace: 'pre-wrap', overflowWrap: 'break-word' }}>
              {msg.content}
            </div>
          </div>
        ))}
      </div>

      {/* 3. 入力エリア：コンパクトかつ骨太なデザイン */}
      <div style={{ padding: '16px', backgroundColor: '#ffffff', borderTop: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '12px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>Name</span>
          <input
            type="text"
            placeholder="名無しさん"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={{ flex: 1, padding: '8px 12px', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '13px', backgroundColor: '#f8fafc', outline: 'none' }}
          />
        </div>

        <textarea
          placeholder="メッセージを入力..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={{ width: '100%', padding: '12px', border: '1px solid #e2e8f0', borderRadius: '8px', minHeight: '80px', fontSize: '14px', resize: 'none', backgroundColor: '#f8fafc', outline: 'none', boxSizing: 'border-box' }}
        />
        
        <button
          onClick={handleSendMessage}
          style={{ width: '100%', padding: '12px', backgroundColor: '#0f172a', color: 'white', fontWeight: '800', fontSize: '15px', border: 'none', borderRadius: '8px', cursor: 'pointer', transition: 'background-color 0.2s' }}
          onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#334155'}
          onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#0f172a'}
        >
          SEND
        </button>
      </div>
    </div>
  );
}
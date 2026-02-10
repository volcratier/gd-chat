import React, { useState, useEffect, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';

// --- Supabaseの設定 ---
const SUPABASE_URL = 'https://ujhbugmvwqhpwkmxneqf.supabase.co'; // ここを書き換え
const SUPABASE_ANON_KEY = 'sb_publishable_BPlP34vztJeAJQpetiE0Jg_UhAami4I'; // あなたのAPI Keyに書き換え
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

type Message = {
  id: string;
  username: string;
  user_id: string; // DBの列名に合わせて user_id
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

    // 1. 初回起動時に過去のメッセージを取得
    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .order('timestamp', { ascending: true })
        .limit(50);
      
      if (data) setMessages(data as Message[]);
    };
    fetchMessages();

    // 2. リアルタイム更新を監視
    const channel = supabase
      .channel('realtime_messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        setMessages((prev) => [...prev, payload.new as Message]);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const generateId = (name: string) => {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash).toString(16).substring(0, 4);
  };

  const handleSendMessage = async () => {
    if (!input.trim()) return;

    const displayName = username.trim() || '名無しさん';
    const userId = generateId(displayName);

    // Supabaseへデータを送信
    const { error } = await supabase.from('messages').insert([
      {
        username: displayName,
        user_id: userId,
        content: input,
      },
    ]);

    if (error) {
      alert('送信に失敗しました...');
      console.error(error);
    } else {
      setInput('');
      if (username.trim()) {
        localStorage.setItem('chat-username', username);
      }
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: 'white', color: '#334155', fontFamily: 'sans-serif', border: '2px solid #cbd5e1' }}>
      
      {/* 1. タイトルエリア */}
      <div style={{ padding: '20px', backgroundColor: 'white' }}>
        <div style={{ padding: '20px', border: '2px solid #cbd5e1', backgroundColor: '#f1f5f9', borderRadius: '8px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: '900', color: 'black', margin: 0 }}>GDチャット</h1>
          <p style={{ fontSize: '14px', color: '#475569', marginTop: '8px', fontWeight: 'bold' }}>お気軽に投稿してください。</p>
        </div>
      </div>

      {/* 2. チャットログ表示エリア */}
      <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '20px 20px 20px 50px', display: 'flex', flexDirection: 'column', gap: '30px' }}>
        {messages.length === 0 && (
          <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: '14px', fontStyle: 'italic' }}>まだ投稿がありません</p>
        )}
        {messages.map((msg) => (
          <div key={msg.id} style={{ borderLeft: '2px solid #e2e8f0', paddingLeft: '15px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '8px', marginBottom: '4px' }}>
              <span style={{ fontWeight: '900', color: 'black', fontSize: '16px' }}>{msg.username}</span>
              <span style={{ fontSize: '12px', color: '#94a3b8', fontFamily: 'monospace' }}>@{msg.user_id}：</span>
              <span style={{ fontSize: '12px', color: '#64748b' }}>({new Date(msg.timestamp).toLocaleString('ja-JP')})</span>
            </div>
            <div style={{ fontSize: '15px', color: '#1e293b', lineHeight: '1.6', whiteSpace: 'pre-wrap', overflowWrap: 'break-word' }}>
              {msg.content}
            </div>
          </div>
        ))}
      </div>

      {/* 3. 入力エリア */}
      <div style={{ padding: '24px', backgroundColor: '#f8fafc', borderTop: '2px solid #cbd5e1', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <span style={{ fontSize: '16px', fontWeight: '900', color: '#334155', minWidth: '3em' }}>名前</span>
          <input
            type="text"
            placeholder="（空欄なら名無しさん）"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={{ flex: 1, padding: '12px', border: '2px solid #94a3b8', borderRadius: '4px', fontSize: '14px' }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <textarea
            placeholder="メッセージを入力してください... (Enterで改行)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            style={{ width: '100%', padding: '12px', border: '2px solid #94a3b8', borderRadius: '4px', minHeight: '150px', fontSize: '14px', resize: 'none' }}
          />
          
          <div>
            <button
              onClick={handleSendMessage}
              style={{ padding: '15px 50px', backgroundColor: 'black', color: 'white', fontWeight: '900', fontSize: '18px', border: 'none', borderRadius: '4px', cursor: 'pointer', borderBottom: '4px solid #334155' }}
            >
              送信
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
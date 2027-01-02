import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    if (import.meta.env.PROD) {
      const swUrl = `${(import.meta.env.BASE_URL || './').replace(/\/?$/, '/')}sw.js`;
      navigator.serviceWorker.register(swUrl).catch(() => undefined);
    } else {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const r of regs) r.unregister().catch(() => undefined);
      }).catch(() => undefined);
    }
  });
}

class AppErrorBoundary extends React.Component<{children: React.ReactNode}, {error: string | null}> {
  state = {error: null as string | null};
  static getDerivedStateFromError(error: Error) {
    return {error: error?.message || 'An unexpected app error occurred.'};
  }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Big Races render error:', error, info.componentStack);
  }
  render() {
    if (this.state.error) {
      return <main style={{minHeight:'100vh',background:'#0b0f18',color:'#fff',padding:'24px',fontFamily:'system-ui'}}>
        <h1 style={{color:'#ffd97a',fontSize:'28px',fontWeight:800}}>Little Red&apos;s Big Races</h1>
        <p style={{marginTop:'18px',fontSize:'18px'}}>The game hit a startup error instead of loading.</p>
        <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',marginTop:'12px',padding:'16px',background:'#1b202b',border:'1px solid #b31926',borderRadius:'12px'}}>{this.state.error}</pre>
        <button onClick={() => location.reload()} style={{marginTop:'18px',padding:'12px 18px',background:'#b31926',color:'#fff',border:'1px solid #ffd97a',borderRadius:'10px',fontWeight:700}}>Reload game</button>
      </main>;
    }
    return this.props.children;
  }
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root mount element');
createRoot(root).render(<AppErrorBoundary><App /></AppErrorBoundary>);

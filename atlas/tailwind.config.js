/** @type {import('tailwindcss').Config} */
// 設計系統：瓷白臨床（見《3D 人體穴位圖 設計研究與設計系統》）
export default { content: ['./index.html','./src/**/*.{ts,tsx}'], theme: {
  extend: {
    fontFamily: { sans: ['Inter','"Noto Sans TC"','system-ui','sans-serif'], serif: ['"Noto Serif TC"','serif'], mono: ['"IBM Plex Mono"','ui-monospace','monospace'] },
    colors: {
      ink: '#12201C', mute: '#55625D', faint: '#87928D', line: '#E1E6E3', mist: '#EEF1EF', porcelain: '#F6F7F5',
      jade: { DEFAULT: '#0E8C80', hover: '#0B7368', tint: '#E3F3F0' },
      cinnabar: { DEFAULT: '#D2553F', tint: '#FBEAE6' },
      amber: { DEFAULT: '#9A6412', tint: '#FFF4E0' },
    },
    fontSize: { cap: ['13px', '20px'], body: ['16px', '27px'], h3: ['16px', '24px'], h2: ['22px', '30px'], name: ['40px', '48px'] },
    borderRadius: { ctl: '10px', card: '14px', dlg: '20px' },
    boxShadow: { float: '0 6px 20px rgba(18,32,28,.08)', dlg: '0 24px 60px rgba(18,32,28,.16)' },
    transitionTimingFunction: { out: 'cubic-bezier(.2,.8,.2,1)' },
  } }, plugins: [] }

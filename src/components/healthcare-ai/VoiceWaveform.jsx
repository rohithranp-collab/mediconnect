export default function VoiceWaveform({ bars = [], active = false, color = 'teal' }) {
  const displayBars = bars.length > 0 ? bars : [22, 42, 68, 36, 78, 55, 90, 48, 72, 35, 62, 40];
  const barClass = color === 'rose' ? 'bg-rose-500' : 'bg-teal-500';

  return (
    <div
      className="flex items-center gap-1 h-8 px-2"
      aria-label={active ? 'Active microphone audio wave' : 'Audio waveform'}
    >
      {displayBars.map((height, idx) => (
        <span
          key={idx}
          className={`w-1 rounded-full transition-all duration-100 ${barClass} ${
            active && bars.length === 0 ? 'animate-pulse' : ''
          }`}
          style={{
            height: `${Math.max(16, Math.min(100, height))}%`,
            animationDelay: `${idx * 65}ms`,
          }}
        />
      ))}
    </div>
  );
}

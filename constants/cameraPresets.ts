export type CameraPreset = {
  id: string;
  name: string;
  group: 'Camera' | 'Scene';
  description: string;
  tint: string;
  overlayOpacity: number;
  icon: string;
};

// These are intentionally lightweight live looks. expo-camera does not expose
// a hardware LUT API, so the translucent tint keeps the preview responsive.
export const cameraPresets: CameraPreset[] = [
  { id: 'classic-digicam', name: 'Classic Digicam', group: 'Camera', description: 'Crisp flash + cool blacks', tint: '#B8D8FF', overlayOpacity: 0.12, icon: 'camera-outline' },
  { id: 'fuji-soft', name: 'Fuji Soft', group: 'Camera', description: 'Warm film tones', tint: '#F4C6A8', overlayOpacity: 0.13, icon: 'aperture-outline' },
  { id: 'leica-mono', name: 'Leica Mono', group: 'Camera', description: 'High-contrast monochrome', tint: '#777777', overlayOpacity: 0.28, icon: 'contrast-outline' },
  { id: 'polaroid-pop', name: 'Polaroid Pop', group: 'Camera', description: 'Bright, playful color', tint: '#FFD4A3', overlayOpacity: 0.16, icon: 'image-outline' },
  { id: 'cinema-35', name: 'Cinema 35', group: 'Camera', description: 'Teal shadows + amber light', tint: '#C7A86B', overlayOpacity: 0.14, icon: 'film-outline' },
  { id: 'golden-hour', name: 'Golden Hour', group: 'Scene', description: 'Soft sunset warmth', tint: '#FF9D52', overlayOpacity: 0.22, icon: 'sunny-outline' },
  { id: 'sunset', name: 'Sunset', group: 'Scene', description: 'Amber skies, rich contrast', tint: '#F05A4F', overlayOpacity: 0.18, icon: 'partly-sunny-outline' },
  { id: 'blue-hour', name: 'Blue Hour', group: 'Scene', description: 'Cool evening mood', tint: '#4169B2', overlayOpacity: 0.2, icon: 'moon-outline' },
  { id: 'city-night', name: 'City Night', group: 'Scene', description: 'Neon-ready low light', tint: '#6B4AA5', overlayOpacity: 0.16, icon: 'flashlight-outline' },
  { id: 'beach-day', name: 'Beach Day', group: 'Scene', description: 'Clean, airy daylight', tint: '#B9E7E8', overlayOpacity: 0.12, icon: 'water-outline' },
];

export const defaultCameraPreset = cameraPresets[0];

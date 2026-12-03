export type CameraPreset = {
  id: string;
  name: string;
  group: 'Film' | 'Camera' | 'Scene' | 'Mono';
  description: string;
  tint: string;
  overlayOpacity: number;
  icon: string;
  filter: string;
};

// These are intentionally lightweight live looks. expo-camera does not expose
// a hardware LUT API, so the translucent tint keeps the preview responsive.
export const cameraPresets: CameraPreset[] = [
  { id: 'classic-digicam', name: 'Classic Digicam', group: 'Camera', description: 'Crisp flash + cool blacks', tint: '#B8D8FF', overlayOpacity: 0.12, icon: 'camera-outline', filter: 'eq=contrast=1.12:saturation=1.08:gamma=0.96,colorbalance=bs=.04' },
  { id: 'fuji-soft', name: 'Fuji Soft', group: 'Film', description: 'Warm film tones', tint: '#F4C6A8', overlayOpacity: 0.13, icon: 'aperture-outline', filter: 'colorbalance=rs=.04:gs=.01:bs=-.02,eq=saturation=1.08:gamma=1.04' },
  { id: 'leica-mono', name: 'Leica Mono', group: 'Mono', description: 'High-contrast monochrome', tint: '#777777', overlayOpacity: 0.28, icon: 'contrast-outline', filter: 'hue=s=0,eq=contrast=1.18:brightness=0.02' },
  { id: 'polaroid-pop', name: 'Polaroid Pop', group: 'Camera', description: 'Bright, playful color', tint: '#FFD4A3', overlayOpacity: 0.16, icon: 'image-outline', filter: 'eq=contrast=1.04:saturation=1.24:brightness=0.03,colorbalance=rs=.05:gs=.02:bs=-.02' },
  { id: 'cinema-35', name: 'Cinema 35', group: 'Film', description: 'Teal shadows + amber light', tint: '#C7A86B', overlayOpacity: 0.14, icon: 'film-outline', filter: 'colorbalance=rs=.08:gs=.01:bs=-.07,eq=contrast=1.1:saturation=1.08' },
  { id: 'gold-200', name: 'Gold 200', group: 'Film', description: 'Sunny nostalgic color', tint: '#F6B95E', overlayOpacity: 0.18, icon: 'sunny-outline', filter: 'colorbalance=rs=.12:gs=.03:bs=-.08,eq=contrast=1.06:saturation=1.18:gamma=1.02' },
  { id: 'portra-soft', name: 'Portra Soft', group: 'Film', description: 'Creamy skin + open shadows', tint: '#E8B99D', overlayOpacity: 0.12, icon: 'people-outline', filter: 'colorbalance=rs=.06:gs=.02:bs=-.02,eq=contrast=0.94:saturation=0.98:gamma=1.06' },
  { id: 'velvia-vivid', name: 'Velvia Vivid', group: 'Film', description: 'Punchy greens + blue skies', tint: '#7CB5A1', overlayOpacity: 0.13, icon: 'leaf-outline', filter: 'eq=contrast=1.18:saturation=1.34:gamma=0.98,colorbalance=gs=.03:bs=.04' },
  { id: 'superia-cool', name: 'Superia Cool', group: 'Film', description: 'Cool cyan everyday film', tint: '#A9D9D4', overlayOpacity: 0.16, icon: 'snow-outline', filter: 'colorbalance=rs=-.04:gs=.02:bs=.08,eq=contrast=1.06:saturation=1.04' },
  { id: 'cinestill-night', name: 'Cine Night', group: 'Film', description: 'Tungsten blue + neon reds', tint: '#4566A6', overlayOpacity: 0.2, icon: 'moon-outline', filter: 'colorbalance=rs=-.08:gs=-.02:bs=.16,eq=contrast=1.2:saturation=1.16:brightness=-.015' },
  { id: 'tri-x', name: 'Tri-X', group: 'Mono', description: 'Documentary contrast + grain', tint: '#6D6D6D', overlayOpacity: 0.3, icon: 'newspaper-outline', filter: 'hue=s=0,eq=contrast=1.3:brightness=-.015:gamma=0.96,noise=alls=5:allf=t' },
  { id: 'acros-clean', name: 'Acros Clean', group: 'Mono', description: 'Silky detailed black & white', tint: '#A4A4A4', overlayOpacity: 0.25, icon: 'scan-outline', filter: 'hue=s=0,eq=contrast=1.08:brightness=0.02:gamma=1.04' },
  { id: 'golden-hour', name: 'Golden Hour', group: 'Scene', description: 'Soft sunset warmth', tint: '#FF9D52', overlayOpacity: 0.22, icon: 'sunny-outline', filter: 'colorbalance=rs=.12:gs=.04:bs=-.08,eq=saturation=1.12:brightness=.03' },
  { id: 'blue-hour', name: 'Blue Hour', group: 'Scene', description: 'Cool evening mood', tint: '#4169B2', overlayOpacity: 0.2, icon: 'moon-outline', filter: 'colorbalance=rs=-.08:gs=.01:bs=.16,eq=contrast=1.08:saturation=1.06' },
  { id: 'beach-day', name: 'Beach Day', group: 'Scene', description: 'Clean, airy daylight', tint: '#B9E7E8', overlayOpacity: 0.12, icon: 'water-outline', filter: 'colorbalance=rs=-.03:gs=.05:bs=.08,eq=brightness=.06:saturation=1.08:gamma=1.06' },
];

export const defaultCameraPreset = cameraPresets[0];

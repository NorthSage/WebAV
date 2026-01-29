import React, { useEffect, useState } from 'react';

export interface Asset {
  id: string;
  type: 'video' | 'audio' | 'image';
  name: string;
  url?: string;
  file?: File;
  thumbnail?: string;
  width?: number;
  height?: number;
  duration?: number;
}

interface MetaData {
  thumbnail: string;
  width?: number;
  height?: number;
  duration?: number;
}

interface AssetLibraryProps {
  onDragStart: (asset: Asset) => void;
}

export const AssetLibrary: React.FC<AssetLibraryProps> = ({ onDragStart }) => {
  const [assets, setAssets] = useState<Asset[]>([]);

  const generateThumbnail = async (file: File): Promise<MetaData> => {
    if (file.type.startsWith('image/')) {
      return new Promise((resolve) => {
        const img = new Image();
        img.src = URL.createObjectURL(file);
        img.onload = () => {
          resolve({
            thumbnail: img.src,
            width: img.width,
            height: img.height,
            duration: 0,
          });
        };
      });
    } else if (file.type.startsWith('video/')) {
      return new Promise((resolve) => {
        const video = document.createElement('video');
        video.src = URL.createObjectURL(file);
        video.currentTime = 1; // Capture frame at 1s
        video.muted = true;
        video.playsInline = true;
        video.crossOrigin = 'anonymous';

        video.onloadeddata = () => {
          // Wait for seek if needed
        };

        video.onseeked = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 160;
          canvas.height = 90;
          canvas
            .getContext('2d')
            ?.drawImage(video, 0, 0, canvas.width, canvas.height);
          resolve({
            thumbnail: canvas.toDataURL(),
            width: video.videoWidth,
            height: video.videoHeight,
            duration: video.duration,
          });
          URL.revokeObjectURL(video.src);
        };

        video.onerror = () => resolve({ thumbnail: '' });
        // Trigger load
        video.load();
      });
    }
    return { thumbnail: '' };
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newAssets: Asset[] = [];
      for (let i = 0; i < e.target.files.length; i++) {
        const file = e.target.files[i];
        let type: Asset['type'] = 'video';
        if (file.type.startsWith('audio')) type = 'audio';
        if (file.type.startsWith('image')) type = 'image';

        const meta = await generateThumbnail(file);

        newAssets.push({
          id: Math.random().toString(36).substr(2, 9),
          type,
          name: file.name,
          file: file,
          thumbnail: meta.thumbnail,
          width: meta.width,
          height: meta.height,
          duration: meta.duration,
        });
      }
      setAssets((prev) => [...prev, ...newAssets]);
    }
  };

  // Expose injection helper for testing
  useEffect(() => {
    (window as any).injectAsset = async (
      url: string,
      type: 'video' | 'audio',
    ) => {
      try {
        const name = url.split('/').pop() || 'asset';
        const resp = await fetch(url);
        const blob = await resp.blob();
        const file = new File([blob], name, {
          type: type === 'video' ? 'video/mp4' : 'audio/mpeg',
        });

        const meta = await generateThumbnail(file);
        setAssets((prev) => [
          ...prev,
          {
            id: Math.random().toString(36).substr(2, 9),
            type,
            name,
            file,
            thumbnail: meta.thumbnail,
            width: meta.width,
            height: meta.height,
            duration: meta.duration,
          },
        ]);
        console.log('Injected', name);
      } catch (e) {
        console.error('Injection failed', e);
      }
    };
  }, []);

  return (
    <div className="asset-library">
      <div style={{ marginBottom: '10px' }}>
        <input
          type="file"
          multiple
          accept="video/*,audio/*,image/*"
          onChange={handleFileChange}
          style={{ width: '100%' }}
        />
      </div>

      <div
        className="assets-list"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
          gap: '12px',
        }}
      >
        {assets.map((asset) => (
          <div
            key={asset.id}
            draggable
            onDragStart={() => onDragStart(asset)}
            className="asset-item"
            style={{
              padding: '0',
              border: 'none',
              borderRadius: '8px',
              cursor: 'grab',
              background: '#2a2a2a',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 2px 5px rgba(0,0,0,0.2)',
              transition: 'transform 0.2s, box-shadow 0.2s',
              position: 'relative',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.3)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'none';
              e.currentTarget.style.boxShadow = '0 2px 5px rgba(0,0,0,0.2)';
            }}
          >
            <div
              style={{
                height: '70px',
                background: '#000',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              {asset.thumbnail ? (
                <img
                  src={asset.thumbnail}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    opacity: 0.9,
                  }}
                />
              ) : (
                <div style={{ color: '#555', fontSize: '24px' }}>
                  {asset.type === 'video'
                    ? '🎬'
                    : asset.type === 'image'
                      ? '🖼️'
                      : '🎵'}
                </div>
              )}
              <div
                style={{
                  position: 'absolute',
                  top: '4px',
                  right: '4px',
                  background: 'rgba(0,0,0,0.7)',
                  color: 'white',
                  fontSize: '9px',
                  fontWeight: 'bold',
                  padding: '2px 4px',
                  borderRadius: '3px',
                  textTransform: 'uppercase',
                }}
              >
                {asset.type}
              </div>
              {asset.duration && asset.duration > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: '4px',
                    right: '4px',
                    fontSize: '10px',
                    color: '#eee',
                    background: 'rgba(0,0,0,0.6)',
                    padding: '1px 3px',
                    borderRadius: '3px',
                    fontFamily: 'monospace',
                  }}
                >
                  {asset.duration.toFixed(1)}s
                </div>
              )}
            </div>
            <div style={{ padding: '8px', background: '#333' }}>
              <div
                style={{
                  fontSize: '12px',
                  color: '#eee',
                  fontWeight: 500,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={asset.name}
              >
                {asset.name}
              </div>
            </div>
          </div>
        ))}
        {assets.length === 0 && (
          <div
            style={{
              gridColumn: '1 / -1',
              border: '2px dashed #444',
              borderRadius: '8px',
              padding: '30px',
              textAlign: 'center',
              color: '#666',
            }}
          >
            <p style={{ margin: 0, fontSize: '0.9em' }}>
              Drag & Drop media files here
            </p>
            <p style={{ margin: '5px 0 0', fontSize: '0.8em', opacity: 0.7 }}>
              Support: MP4, PNG, JPG
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

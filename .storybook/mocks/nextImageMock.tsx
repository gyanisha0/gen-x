import React from 'react';

interface ImageProps {
  src: string | { src: string };
  alt?: string;
  width?: number;
  height?: number;
  style?: React.CSSProperties;
  [key: string]: any;
}

function nextImageMock({ src, alt, width, height, style, ...props }: ImageProps) {
  const imagePath = typeof src === 'string' ? src : src.src;
  const absolutePath = imagePath.startsWith('.') ? imagePath : `.${imagePath}`;
  
  return React.createElement('img', {
    src: absolutePath,
    alt,
    width,
    height,
    style: { objectFit: 'cover', ...style },
    ...props
  });
}

export default nextImageMock;
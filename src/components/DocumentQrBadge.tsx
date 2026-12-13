import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { buildDocumentVerificationUrl } from '../utils/operationsLogic';

interface DocumentQrBadgeProps {
  docCode: string;
  lang?: 'ar' | 'en';
  size?: number;
}

export const DocumentQrBadge: React.FC<DocumentQrBadgeProps> = ({
  docCode,
  lang = 'ar',
  size = 76,
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const isAr = lang === 'ar';

  useEffect(() => {
    let active = true;
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://flowlines.pro';
    const verifyUrl = buildDocumentVerificationUrl(docCode, origin);

    QRCode.toDataURL(verifyUrl, {
      margin: 1,
      width: size * 2,
      color: {
        dark: '#101C2C',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [docCode, size]);

  if (!docCode) return null;

  return (
    <div className="inline-flex items-center gap-3 p-2.5 rounded-lg border border-gray-200 bg-[#F6F8FA]">
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={`QR ${docCode}`}
          width={size}
          height={size}
          className="rounded border border-gray-200 bg-white shrink-0"
        />
      ) : (
        <div
          style={{ width: size, height: size }}
          className="rounded border border-gray-200 bg-white flex items-center justify-center text-[10px] font-mono text-gray-400 shrink-0"
        >
          QR
        </div>
      )}
      <div className="text-[10px] leading-relaxed text-gray-600">
        <p className="font-bold text-[#101C2C]">
          {isAr ? 'رمز التحقق الرقمي للوثيقة' : 'Digital Authenticity QR'}
        </p>
        <p className="font-mono font-semibold text-[#2877B8] mt-0.5" dir="ltr">
          {docCode}
        </p>
        <p className="text-gray-500 mt-0.5">
          {isAr
            ? 'امسح الرمز للتحقق المباشر عبر بوابة فلو لاينز'
            : 'Scan to verify authenticity on FLOW LINES portal'}
        </p>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from "react";
import api from "@/config/api";

interface ActivationQRCodeProps {
  qrCode: string;
}

const ActivationQRCode: React.FC<ActivationQRCodeProps> = ({ qrCode }) => {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let cancelled = false, blobUrl: string | undefined;
    setUrl(undefined);
    if (qrCode && /^\/sims\/\d+\/customer-qr$/.test(qrCode)) {
      api.get(qrCode, { responseType: 'blob' }).then(({ data }) => {
        blobUrl = URL.createObjectURL(data);
        if (cancelled) URL.revokeObjectURL(blobUrl); else setUrl(blobUrl);
      }).catch(() => { if (!cancelled) setUrl(undefined); });
    }
    return () => { cancelled = true; if (blobUrl) URL.revokeObjectURL(blobUrl); };
  }, [qrCode]);
  return (
    <div className="border border-[#0000004D] md:rounded-[12px] rounded-lg md:w-full w-[95%] mx-auto overflow-hidden aspect-square">
      <img
        className="w-full h-full object-contain"
        src={url}
        alt="QR Code"
      />
    </div>
  );
};

export default ActivationQRCode;
